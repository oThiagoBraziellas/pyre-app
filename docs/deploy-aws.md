# Deploy do backend PYRE na AWS

Estado em 14/12/2026. Conta `899810483921`, região `sa-east-1`, perfil local `bmai`.

**URL base da API:** `https://56-126-66-85.sslip.io` (também em `.env.local` como `EXPO_PUBLIC_API_URL`).

## Arquitetura escolhida

```
App (Expo web/nativo) ──HTTPS──> EC2 PyreApi (t4g.micro, AL2023 arm64)
                                   Caddy :443 (Let's Encrypt automático, hostname sslip.io)
                                     └─> Node 24 :8080 (127.0.0.1), serviço systemd pyre-api
                                           └─> RDS PostgreSQL 17 pyre-db (privado, TLS com CA da RDS)
```

Por que EC2 + Caddy e não Lambda + API Gateway:
- Três funções (`ical-proxy`, `send-push`, `meal-vision`) precisam de internet. Lambda dentro da VPC (necessário para alcançar o RDS privado) não sai para a internet sem NAT Gateway, que custa cerca de US$ 40/mês sozinho em `sa-east-1`. Aurora Data API evitaria a VPC, mas troca o driver `pg` e encarece o banco.
- Um único processo Node atende todas as rotas, com rate limit em memória e o mesmo código que roda nos testes.
- O mesmo servidor é portável para Lambda depois (o roteador em `backend/src/app.ts` não depende de `node:http` além da assinatura `(req, res)`).

Trade-offs aceitos: uma única instância (sem alta disponibilidade), hostname `sslip.io` em vez de domínio próprio, e Cognito ainda não usado (auth própria com e-mail/senha e JWT HS256, conforme `docs/api-contract.md`).

## Recursos (todos com `Project=Pyre`)

| Recurso | Nome / Name | ID |
|---|---|---|
| RDS PostgreSQL 17.12, db.t4g.micro, 20 GB gp3, criptografado, single-AZ, backup 7 dias, proteção contra exclusão, sem acesso público | `pyre-db` / PyreDb | `db-N7DS3L4YERQ6LGOPYKMOHSJELQ`, endpoint `pyre-db.cte4cagg4nqd.sa-east-1.rds.amazonaws.com` (sa-east-1a), banco `pyre` |
| DB subnet group (subnets padrão) | `pyre-db-subnets` / PyreDbSubnets | |
| SG do banco: 5432 só a partir do PyreApiSg | PyreDbSg | `sg-07448de52987c7cae` |
| SG da API: 80 e 443 abertos, **22 fechado** | PyreApiSg | `sg-071b50a35699ca36d` |
| EC2 t4g.micro, AL2023 arm64, disco 10 GB gp3 criptografado, IMDSv2 obrigatório | PyreApi | `i-00f356cdddd891cd8` (privado 172.31.31.65, sa-east-1b) |
| Elastic IP | PyreApiIp | `eipalloc-06d31d55af45158c6` = `56.126.66.85` |
| Papel IAM da EC2 (SSM + ler só `pyre/api` + ler só `releases/*` do bucket) | PyreApiRole / PyreApiProfile | |
| Bucket de artefatos (privado, AES256, releases expiram em 60 dias) | `pyre-artifacts-899810483921` / PyreArtifacts | |
| Segredo | `pyre/api` / PyreApiSecret | `arn:aws:secretsmanager:sa-east-1:899810483921:secret:pyre/api-LPesaC` |

Nenhum recurso BMAI existente foi alterado (RDS `bmai-saas-*`, `claraval-agente-db`, EC2s e seus SGs intactos).

## Segredos (só caminhos)

- AWS Secrets Manager: `pyre/api` (JSON com `DB_ADMIN_PASSWORD`, `DB_APP_PASSWORD`, `JWT_SECRET`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `MEAL_VISION_API_KEY`).
- Cópia local: `~/.config/pyre/api.env` (chmod 600, fora do repositório). IDs não secretos: `~/.config/pyre/state.env`.
- Na EC2: `/opt/pyre/shared/api.env` (root:pyre 640, sem a senha de admin) e `/opt/pyre/shared/admin.env` (root 600, só para migrações e `admin.sh`). São regravados a partir do Secrets Manager a cada deploy.
- O banco tem dois papéis: `pyreadmin` (dono do esquema, usado só nas migrações) e `pyre_app` (só SELECT/INSERT/UPDATE/DELETE, usado pela API).

Para ligar o `meal-vision`: grave a chave do Gemini em `MEAL_VISION_API_KEY` dentro do segredo `pyre/api` (console ou `aws secretsmanager put-secret-value`) e rode `infra/deploy-api.sh`. O provedor (`backend/src/fn/mealVisionProvider.ts`) ainda não foi testado com chave real. Sem chave, a rota responde 503 `indisponivel` e já consome a cota diária (5).

## Operação

Pré-requisitos locais: AWS CLI v2 com perfil `bmai`, Node ≥ 22, Docker (para os testes).

| Ação | Comando |
|---|---|
| Criar/atualizar infraestrutura (idempotente) | `infra/up.sh` |
| Publicar versão nova | `infra/deploy-api.sh` |
| Ver releases, serviços e `/health` | `infra/status-api.sh` |
| Voltar para a release anterior | `infra/rollback-api.sh` |
| Apagar um usuário e todos os dados dele | `infra/admin.sh delete-user <email>` |
| Destruir tudo do PYRE (pede `CONFIRMO`; RDS deixa snapshot final) | `infra/down.sh` |

Como o deploy funciona (`deploy-api.sh` + `remote.sh`):
1. `npm ci`, typecheck e build local com esbuild (`backend/dist/`: `server.mjs`, `migrate.mjs`, `admin.mjs`, `migrations/`, `VERSION`). Nada é compilado no servidor.
2. Testes de integração contra Postgres 17 em Docker (`backend/test/run-integration.sh`). `SKIP_TESTS=1` pula.
3. Artefato `.tgz` vai para `s3://pyre-artifacts-899810483921/releases/`, com SHA-256 conferido na EC2.
4. Via SSM Run Command (sem SSH): extrai em `/opt/pyre/releases/<data>-<versão>` (diretório novo), regrava o env, roda as migrações, troca o symlink `/opt/pyre/current` de forma atômica, reinicia `pyre-api` e confere `/health` (db true e versão nova). Se falhar, volta sozinho para a release anterior.
5. Mantém as 4 releases mais recentes, além da atual e da anterior.

Migrações: `backend/db/migrations/NNN_nome.sql`, aplicadas em ordem com advisory lock e registradas em `schema_migrations`. Escreva migrações aditivas (a release anterior precisa continuar funcionando após a migração, para o rollback ser seguro).

Acesso de shell, se precisar: `aws ssm start-session --target i-00f356cdddd891cd8` (requer o plugin do Session Manager). A porta 22 fica fechada.

## Custo mensal estimado (sob demanda, sa-east-1)

| Item | US$/mês |
|---|---|
| RDS db.t4g.micro single-AZ | ~21 |
| RDS 20 GB gp3 (backup até 20 GB sem custo) | ~4,5 |
| EC2 t4g.micro | ~10 |
| EBS 10 GB gp3 | ~1,5 |
| IPv4 público (Elastic IP) | ~3,7 |
| Secrets Manager (1 segredo) | 0,40 |
| S3, SSM, tráfego (baixo volume) | < 1 |
| **Total** | **~US$ 42** |

Economia possível: parar o RDS fora de uso (até 7 dias por vez) ou usar Reserved Instances.

## Diferenças e decisões em relação ao contrato

- `POST /fn/token-issue` devolve também `id` (necessário para o `DELETE /fn/token-issue/:id`).
- `POST /fn/send-push` com o teto diário atingido devolve `200 { sent: false, remainingToday: 0 }`. Sem nenhuma inscrição salva nem enviada: `400 sem_inscricao`. Inscrições enviadas são guardadas; as que respondem 404/410 são removidas.
- `POST /fn/meal-vision` com cota esgotada: `429 limite_diario` com `remainingToday: 0`; o 503 `indisponivel` também traz `remainingToday`.
- `GET /sync/pull` devolve `now` com margem de 2 s (docs recentes podem vir de novo; inofensivo com LWW). Acima de 5000 docs por página vem `more: true` e o cliente deve repetir com o `now` recebido.
- `POST /sync/push`: até 500 ops por envio, documento até 256 KB, `collection` em `^[a-z][a-z0-9_]{0,39}$`. Uma op malformada recusa o lote inteiro com `400 op_invalida` (a mensagem cita o `op_id`). Empate de `updated_at` mantém o que já está no servidor. `op_id` é único por usuário.
- `widget-now` escolhe o bloco em curso (`start ≤ agora < end`, `end` padrão 1 h) ou o próximo; `start`/`end` aceitam ISO ou epoch ms. `readiness` e `loadNote` vêm do bloco ou, se faltarem, do doc `settings` mais recente.
- `sleep-intake` grava o doc `sleep` com id `intake-<date>`.
- Dias das cotas seguem `America/Sao_Paulo`. Rate limit de `/auth/*`: 10 por minuto por IP.
- JWT HS256 com validade de 30 dias, emissor `pyre-api`, audiência `pyre-app`.

## Pendências

- Domínio próprio (ex.: `api.pyre.<domínio>`): criar o registro A para `56.126.66.85`, trocar o hostname no `/etc/caddy/Caddyfile` e o `PUBLIC_URL` (o `deploy-api.sh` usa `API_HOST` de `~/.config/pyre/state.env`).
- Apple/Google login e Cognito (design §1) ainda não implementados.
- `meal-vision` sem chave de modelo.
- Alarmes CloudWatch (CPU/créditos da EC2, armazenamento livre do RDS) não criados.
- A versão publicada termina em `-dirty` porque o código ainda não estava commitado; após o commit, rode `infra/deploy-api.sh` para o `/health` mostrar o commit limpo.
