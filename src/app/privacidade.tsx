import React from 'react';
import { LegalPage, type Section } from '@/ui/LegalPage';

const S: Section[] = [
  ['Quem cuida dos seus dados', [
    'O PYRE é mantido por Thiago Braziellas, que é o controlador e o encarregado pelo tratamento de dados (LGPD, art. 41). Contato: braziellasth@gmail.com.',
  ]],
  ['O que coletamos', [
    'Conta: e-mail, senha (guardada só como hash bcrypt, nunca em texto) e, se você informar, seu nome.',
    'Rotina: treinos, cargas, refeições, água, sono, estudos, hábitos, agenda e metas que você registra.',
    'Dados do corpo, se você informar: sexo, idade, altura e peso. São dados pessoais sensíveis de saúde (LGPD, art. 11).',
    'Localização: só durante a corrida que você inicia. O trajeto fica no aparelho e, se você tiver conta, é salvo nela com os outros registros. O mapa de fundo vem do OpenFreeMap, que recebe a região exibida e o endereço IP, sem o seu trajeto nem a sua conta.',
    'Fotos de refeição: só quando você usa a leitura por foto. A imagem é enviada para análise e não fica guardada no servidor.',
    'Código de barras: a câmera lê só o número, no aparelho. O número é consultado na base pública Open Food Facts, que recebe também o endereço IP, sem a sua conta. Nenhuma imagem é enviada.',
    'Registros técnicos: data de criação da conta, último acesso e ações de segurança (login, troca de senha, exclusão), com o endereço IP.',
  ]],
  ['Para que usamos', [
    'Montar sua linha do tempo, metas de calorias, proteína e água, progressão de treino e revisões de estudo.',
    'Sincronizar seus dados entre aparelhos e enviar e-mails da conta (confirmação e troca de senha).',
    'Base legal: seu consentimento explícito no cadastro, que você pode retirar a qualquer momento excluindo a conta.',
  ]],
  ['Inteligência artificial', [
    'O assistente e a leitura de foto usam o Amazon Bedrock, na conta AWS do PYRE. O assistente recebe só a sua pergunta e um resumo do dia (por exemplo, água bebida e meta), sem nome, e-mail ou identificador.',
    'Os modelos não são treinados com seus dados. Há limite diário de uso por conta.',
  ]],
  ['Onde ficam', [
    'Nos servidores da Amazon Web Services em São Paulo (sa-east-1), em banco PostgreSQL com acesso restrito e isolamento por usuário. Também ficam no seu aparelho para funcionar sem internet.',
    'Backups diários são guardados por 14 dias e depois apagados.',
  ]],
  ['Com quem compartilhamos', [
    'Não vendemos nem compartilhamos seus dados para publicidade. Usamos apenas a AWS (hospedagem, e-mail e IA) e a Vercel (hospedagem da versão web), como operadores.',
  ]],
  ['Seus direitos', [
    'No Perfil, em Conta, você pode exportar todos os seus dados (JSON e CSV), trocar a senha e excluir a conta. A exclusão apaga a conta e todos os registros na hora; cópias em backup somem em até 14 dias.',
    'Para correção, informação ou qualquer outro pedido da LGPD (art. 18), escreva para braziellasth@gmail.com. Respondemos em até 15 dias.',
  ]],
  ['Idade', ['O PYRE é para maiores de 18 anos.']],
  ['Mudanças', ['Se esta política mudar de forma relevante, avisamos no app antes de valer.']],
];

export default function Privacidade() {
  return <LegalPage title="Política de privacidade" updated="26/12/2026" sections={S} />;
}
