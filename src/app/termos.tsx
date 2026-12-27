import React from 'react';
import { LegalPage, type Section } from '@/ui/LegalPage';

const S: Section[] = [
  ['O que é o PYRE', [
    'Um app gratuito para organizar treino, alimentação, sono, estudos e hábitos num único dia. Ao criar a conta você concorda com estes termos e com a política de privacidade.',
  ]],
  ['Não é orientação médica', [
    'Metas de calorias, macronutrientes, água, sono e cargas de treino são estimativas automáticas a partir do que você informa. Não substituem médico, nutricionista ou educador físico.',
    'Procure um profissional antes de mudar a dieta ou começar treinos intensos, principalmente se tiver doença, lesão, gravidez ou histórico de transtorno alimentar. Pare o exercício e procure ajuda em caso de dor no peito, tontura ou falta de ar.',
    'O assistente e a leitura de foto podem errar. Confira porções e valores antes de salvar.',
  ]],
  ['Sua conta', [
    'Você precisa ter 18 anos ou mais e usar um e-mail seu. Guarde sua senha; ela é pessoal.',
    'Você é responsável pelo que registra. Não use o PYRE para guardar dados de outras pessoas.',
  ]],
  ['Uso aceitável', [
    'Não tente acessar dados de outros usuários, sobrecarregar o serviço ou contornar limites. Contas que fizerem isso podem ser suspensas.',
  ]],
  ['Comunidade', [
    'Publique só o que é seu, ou com autorização de quem aparece. É proibido assédio, discurso de ódio, nudez, spam, venda de substâncias, incentivo a transtorno alimentar e se passar por outra pessoa.',
    'O que você publica continua seu. Você só autoriza o PYRE a mostrar para quem você escolheu, enquanto não apagar.',
    'Você pode denunciar e bloquear. Conteúdo denunciado por três pessoas sai do ar até ser analisado por uma pessoa.',
    'Quem desrespeitar as regras pode ter o conteúdo removido e ficar sem publicar, comentar e conversar por 1, 7 ou 30 dias. O motivo é informado e dá para contestar uma vez.',
  ]],
  ['Fotos de inspiração', ['As fotos de "Para se inspirar" vêm do StockSnap, em licença CC0. São fotos de banco de imagens, não de usuários do PYRE.']],
  ['Disponibilidade', [
    'O PYRE funciona sem internet e sincroniza quando a conexão volta. O serviço online pode ficar fora do ar em manutenções ou falhas; mantemos backups diários, mas exporte seus dados se eles forem importantes para você.',
    'O app é oferecido como está, sem garantia de resultado de saúde ou desempenho.',
  ]],
  ['Letra à mão', ['A fonte Covered By Your Grace é de Kimberly Geswein, sob a licença SIL Open Font License 1.1.']],
  ['Desenhos dos exercícios', [
    'Os desenhos vêm do Everkinetic e do Workout Guide, de Bryl Lim, sob a licença Creative Commons BY-SA 4.0 (creativecommons.org/licenses/by-sa/4.0). O PYRE igualou a espessura do traço, recortou, redimensionou e coloriu as imagens e desenhou a caixa do salto; elas continuam sob a mesma licença.',
    'Os ícones são do Phosphor Icons, sob a licença MIT (phosphoricons.com).',
  ]],
  ['Encerramento', [
    'Você pode excluir sua conta a qualquer momento pelo Perfil. Se o PYRE for encerrado, avisamos com pelo menos 30 dias para você exportar seus dados.',
  ]],
  ['Contato', ['Thiago Braziellas · braziellasth@gmail.com. Lei aplicável: Brasil.']],
];

export default function Termos() {
  return <LegalPage title="Termos de uso" updated="26/12/2026" sections={S} />;
}
