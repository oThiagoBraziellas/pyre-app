import React from 'react';
import { LegalPage, type Section } from '@/ui/LegalPage';

const S: Section[] = [
  ['Quem cuida dos seus dados', [
    'O PYRE é mantido por Thiago Braziellas, que é o controlador e o encarregado pelo tratamento de dados (LGPD, art. 41). Contato: braziellasth@gmail.com.',
  ]],
  ['O que coletamos', [
    'Conta: nome, e-mail e senha (guardada só como hash bcrypt, nunca em texto).',
    'Rotina: treinos, cargas, refeições, água, sono, estudos, hábitos, agenda e metas que você registra.',
    'Como você está, se você contar: disposição, dia puxado, tempo livre e avisos de dor, sono ou mal-estar. Também guardamos por 90 dias o que você escolheu nas sugestões do dia. São dados sensíveis de saúde e você pode apagar as escolhas em Como o plano foi ajustado.',
    'Dados do corpo, se você informar: sexo, idade, altura e peso. São dados pessoais sensíveis de saúde (LGPD, art. 11).',
    'Localização: só durante a corrida que você inicia. O trajeto é salvo na sua conta com os outros registros. O mapa de fundo vem do OpenFreeMap, que recebe a região exibida e o endereço IP, sem o seu trajeto nem a sua conta.',
    'Fotos de refeição: só quando você usa a leitura por foto. A imagem é enviada para análise e não fica guardada no servidor.',
    'Código de barras: a câmera lê só o número, no aparelho. O número é consultado na base pública Open Food Facts, que recebe também o endereço IP, sem a sua conta. Nenhuma imagem é enviada.',
    'Registros técnicos: data de criação da conta, último acesso e ações de segurança (login, troca de senha, exclusão), com o endereço IP.',
  ]],
  ['Comunidade', [
    'Participar é opcional e só começa quando você cria o perfil social. Até lá, ninguém vê você.',
    'Quem participa vê seu nome, @, foto, texto de apresentação, clubes, seguidores e o que você publicar para todos. O que você publica para seguidores ou para um clube aparece só para eles. Treino, comida, peso e sono nunca são publicados sozinhos: os números só vão junto se você ligar a opção na publicação.',
    'As fotos são gravadas de novo antes do envio, sem local nem dados da câmera. Quem tiver o endereço exato de uma foto publicada consegue abri-la até você apagar.',
    'Conversas ficam guardadas no servidor e só são mostradas às duas pessoas. Não têm criptografia de ponta a ponta. Mensagens, publicações e pessoas denunciadas podem ser analisadas por quem mantém o PYRE.',
    'Ao apagar o perfil social, somem suas publicações, fotos, comentários, curtidas e conversas. Se houver uma suspensão em curso, guardamos só a data em que ela termina. Clubes que você criou passam para outro participante, ou são apagados se não houver ninguém.',
  ]],
  ['Denúncias', [
    'Quando alguém denuncia, guardamos uma cópia do que foi denunciado, para a análise valer mesmo se o original for apagado. Só quem modera vê essa cópia e quem denunciou. A pessoa denunciada nunca fica sabendo quem foi.',
    'Você acompanha suas denúncias em Comunidade, Segurança. Se a sua conta for suspensa, mostramos o motivo e você pode contestar uma vez.',
  ]],
  ['Notificações', [
    'Só chegam se você ligar. Guardamos o endereço de entrega que o seu navegador cria, o fuso horário, os avisos que você desligou e os horários dos lembretes.',
    'O aviso passa pelo serviço do seu navegador (Google, Apple, Mozilla ou Microsoft), com o conteúdo cifrado. O texto de uma mensagem ou de um comentário nunca vai no aviso, só o nome de quem mandou.',
    'Você desliga quando quiser em Configurações, Notificações. Sair da conta também desliga neste aparelho.',
  ]],
  ['Apple Saúde e Health Connect', [
    'Só se você conectar, o PYRE lê sono, peso, passos e batimento em repouso do Apple Saúde (iPhone) ou do Health Connect (Android). Usamos esses dados para mostrar sua evolução e ajustar o treino do dia.',
    'O que é lido fica neste aparelho. Não vai para os nossos servidores nem para a inteligência artificial, não é vendido e não é usado para publicidade.',
    'O PYRE grava lá os treinos de força e as corridas que você concluir depois de conectar, com horário, calorias estimadas e distância.',
    'Você pode desconectar em Configurações, Conexões, e escolher se apaga o que foi importado. A permissão é retirada no app Saúde ou no Health Connect. Sair da conta ou excluí-la também apaga os dados importados deste aparelho.',
  ]],
  ['Para que usamos', [
    'Montar sua linha do tempo, metas de calorias, proteína e água, progressão de treino e revisões de estudo.',
    'Sincronizar seus dados entre aparelhos e enviar o e-mail de troca de senha quando você pedir.',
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
    'Se você entrar na comunidade, outras pessoas veem o que está descrito em Comunidade. Fora isso, não vendemos nem compartilhamos seus dados para publicidade. Usamos apenas a AWS (hospedagem, e-mail e IA) e a Vercel (hospedagem da versão web), como operadores. O mapa da corrida (OpenFreeMap) e a consulta de código de barras (Open Food Facts) recebem só o que está descrito acima.',
  ]],
  ['Seus direitos', [
    'No Perfil, em Conta, você pode exportar todos os seus dados (JSON e CSV), trocar a senha e excluir a conta. A exclusão apaga a conta e todos os registros na hora, e tira o seu identificador e o IP dos registros de segurança; cópias em backup somem em até 14 dias.',
    'Para correção, informação ou qualquer outro pedido da LGPD (art. 18), escreva para braziellasth@gmail.com. Respondemos em até 15 dias.',
  ]],
  ['Idade', ['O PYRE é para maiores de 18 anos.']],
  ['Mudanças', ['Se esta política mudar de forma relevante, avisamos no app antes de valer.']],
];

export default function Privacidade() {
  return <LegalPage title="Política de privacidade" updated="26/12/2026" sections={S} />;
}
