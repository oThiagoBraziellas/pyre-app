import type { MoveKey } from '@/ui/figure/frames';

export type Equip = 'Barra' | 'Halteres' | 'Máquina' | 'Polia' | 'Peso do corpo' | 'Kettlebell' | 'Acessório';
export interface CatalogExercise {
  /** é também o movimento da demonstração */ key: MoveKey;
  name: string; muscle: string; equip: Equip; compound: boolean; reps: number; restSec: number; kg: number | null;
  /** o alvo é tempo, não repetição */ unit?: 's' | 'min';
  steps: string[]; mistake: string;
}

const B = 'Barra', H = 'Halteres', M = 'Máquina', P = 'Polia', C = 'Peso do corpo', K = 'Kettlebell', A = 'Acessório';
type Line = [MoveKey, string, Equip, 0 | 1, number, number, number | null, string, string, ('s' | 'min')?];

// chave, nome, aparelho, composto, repetições, descanso, carga inicial, como fazer (passos separados por |), erro comum.
// Os nomes ligam o histórico: não renomear.
const BY_MUSCLE: Record<string, Line[]> = {
  Peito: [
    ['supino', 'Supino Reto', B, 1, 10, 90, 50, 'Deite com os olhos sob a barra e os pés firmes no chão.|Junte as escápulas e desça a barra até o meio do peito.|Empurre até estender os braços, sem tirar o quadril do banco.', 'Abrir os cotovelos a 90 graus. Mantenha cerca de 45 graus do tronco.'],
    ['supino-halteres', 'Supino Reto Halteres', H, 1, 10, 90, 20, 'Deite com um halter em cada mão, na linha do peito.|Empurre para cima aproximando os halteres.|Desça devagar até sentir o peito alongar.', 'Bater os halteres em cima e perder a tensão.'],
    ['supino-inclinado', 'Supino Inclinado Halteres', H, 1, 10, 90, 20, 'Incline o banco a cerca de 30 graus.|Empurre os halteres para cima, na linha da parte alta do peito.|Desça com controle até a altura do peito.', 'Inclinar demais o banco e passar o esforço para o ombro.'],
    ['supino-inclinado-barra', 'Supino Inclinado Barra', B, 1, 10, 90, 40, 'Ajuste o banco a cerca de 30 graus.|Desça a barra até logo abaixo da clavícula.|Empurre mantendo as escápulas juntas.', 'Quicar a barra no peito para ganhar impulso.'],
    ['supino-declinado', 'Supino Declinado', B, 1, 10, 90, 50, 'Prenda bem as pernas no banco declinado.|Desça a barra até a parte baixa do peito.|Empurre até estender os braços.', 'Descer a barra na direção do pescoço.'],
    ['supino-maquina', 'Supino na Máquina', M, 1, 12, 75, 40, 'Regule o assento com as pegadas na altura do peito.|Empurre soltando o ar.|Volte devagar, sem encostar os pesos.', 'Desencostar as costas para empurrar mais.'],
    ['crucifixo', 'Crucifixo', H, 0, 12, 60, 12, 'Deite com os braços para cima e os cotovelos pouco dobrados.|Abra os braços em arco até a altura do peito.|Feche como se abraçasse uma árvore.', 'Dobrar e esticar o cotovelo, virando um supino.'],
    ['crucifixo-inclinado', 'Crucifixo Inclinado', H, 0, 12, 60, 10, 'Use o banco a cerca de 30 graus.|Abra os braços em arco, com os cotovelos fixos.|Feche apertando a parte alta do peito.', 'Descer além do conforto do ombro.'],
    ['voador', 'Voador', M, 0, 12, 60, 35, 'Regule o banco com os braços na altura do peito.|Feche os braços e segure um segundo.|Abra devagar até sentir alongar.', 'Soltar o peso na volta.'],
    ['crossover', 'Crossover', P, 0, 12, 60, 15, 'Dê um passo à frente entre as polias.|Puxe as mãos para baixo e para a frente do corpo.|Volte devagar com os cotovelos pouco dobrados.', 'Balançar o tronco para puxar mais carga.'],
    ['flexao', 'Flexão de Braço', C, 1, 15, 60, null, 'Mãos um pouco além dos ombros, corpo em linha reta.|Desça até o peito quase tocar o chão.|Empurre o chão mantendo o abdômen firme.', 'Deixar o quadril cair.'],
    ['flexao-inclinada', 'Flexão Inclinada', C, 1, 15, 60, null, 'Apoie as mãos em um banco firme.|Desça o peito até o banco com o corpo reto.|Empurre até estender os braços.', 'Dobrar o quadril em vez de descer o corpo todo.'],
    ['flexao-joelhos', 'Flexão com Joelhos', C, 1, 12, 60, null, 'Apoie os joelhos e alinhe do joelho ao ombro.|Desça o peito perto do chão.|Empurre sem deixar o quadril ficar para trás.', 'Ficar de quatro em vez de manter a linha reta.'],
    ['flexao-diamante', 'Flexão Diamante', C, 1, 10, 60, null, 'Junte as mãos sob o peito, formando um losango.|Desça com os cotovelos perto do corpo.|Empurre até estender.', 'Abrir os cotovelos e forçar o punho.'],
    ['paralelas', 'Paralelas', C, 1, 10, 90, null, 'Suba nas barras com os braços estendidos.|Incline um pouco o tronco e desça até 90 graus no cotovelo.|Empurre até estender.', 'Descer demais e forçar a frente do ombro.'],
    ['pullover', 'Pullover', H, 0, 12, 60, 16, 'Deite segurando um halter acima do peito.|Leve o halter para trás da cabeça com os braços quase retos.|Volte pela mesma linha.', 'Arquear a lombar ao levar o peso para trás.'],
  ],
  Costas: [
    ['barra-fixa', 'Barra Fixa Pronada', C, 1, 8, 120, null, 'Segure a barra com as palmas para a frente.|Puxe os cotovelos para baixo até o queixo passar da barra.|Desça até estender os braços.', 'Balançar as pernas para subir.'],
    ['barra-supinada', 'Barra Fixa Supinada', C, 1, 8, 120, null, 'Segure a barra com as palmas para você.|Suba levando o peito à barra.|Desça devagar até estender.', 'Fazer só metade do movimento.'],
    ['puxada-alta', 'Puxada Alta', P, 1, 12, 90, 55, 'Sente com as coxas presas no apoio.|Puxe a barra até a parte alta do peito.|Suba devagar até estender os braços.', 'Puxar atrás da nuca ou jogar o tronco para trás.'],
    ['puxada-triangulo', 'Puxada Triângulo', P, 1, 12, 90, 50, 'Segure o triângulo com as palmas frente a frente.|Puxe até o peito, com os cotovelos junto ao corpo.|Volte alongando bem as costas.', 'Encolher os ombros durante a puxada.'],
    ['remada-curvada', 'Remada Curvada', B, 1, 10, 90, 70, 'Incline o tronco com as costas retas e os joelhos soltos.|Puxe a barra até o umbigo.|Desça controlando, sem arredondar as costas.', 'Subir o tronco a cada repetição.'],
    ['remada-unilateral', 'Remada Unilateral', H, 0, 10, 60, 26, 'Apoie a mão e o joelho no banco.|Puxe o halter na direção do quadril.|Desça até alongar, sem girar o tronco.', 'Girar o corpo para subir o peso.'],
    ['remada-baixa', 'Remada Baixa', P, 1, 12, 75, 50, 'Sente com o tronco reto e os joelhos pouco dobrados.|Puxe até a barriga juntando as escápulas.|Volte devagar até alongar.', 'Balançar o tronco para a frente e para trás.'],
    ['remada-cavalinho', 'Remada Cavalinho', B, 1, 10, 90, 40, 'Fique sobre a barra com o tronco inclinado.|Puxe até o peito, com os cotovelos para trás.|Desça sem soltar as costas.', 'Arredondar a lombar com carga alta.'],
    ['remada-maquina', 'Remada na Máquina', M, 1, 12, 75, 45, 'Regule o apoio na altura do peito.|Puxe levando os cotovelos para trás.|Volte devagar até estender.', 'Afastar o peito do apoio.'],
    ['remada-invertida', 'Remada Invertida', C, 1, 12, 75, null, 'Deite sob uma barra baixa e segure com os braços estendidos.|Puxe o peito até a barra com o corpo reto.|Desça devagar.', 'Deixar o quadril cair.'],
    ['pulldown-reto', 'Pulldown Braços Retos', P, 0, 12, 60, 25, 'De frente para a polia alta, segure com os braços quase retos.|Leve a barra até as coxas.|Volte até a altura dos olhos.', 'Dobrar os cotovelos e virar tríceps.'],
    ['hiperextensao', 'Hiperextensão Lombar', A, 0, 12, 60, null, 'Prenda os pés e apoie o quadril no banco.|Desça com as costas retas.|Suba até alinhar o corpo.', 'Passar da linha reta e forçar a lombar.'],
    ['superman', 'Superman', C, 0, 12, 45, null, 'Deite de barriga para baixo com os braços à frente.|Eleve braços e pernas juntos.|Segure dois segundos e desça.', 'Jogar a cabeça para trás.'],
  ],
  Ombro: [
    ['desenvolvimento', 'Desenvolvimento Halteres', H, 1, 10, 90, 16, 'Sente com os halteres na altura das orelhas.|Empurre para cima até quase estender.|Desça até a linha do queixo.', 'Arquear a lombar para empurrar.'],
    ['desenvolvimento-barra', 'Desenvolvimento Barra', B, 1, 10, 90, 30, 'Em pé, com a barra apoiada na frente dos ombros.|Empurre para cima, passando rente ao rosto.|Desça até a clavícula.', 'Usar as pernas para ajudar.'],
    ['desenvolvimento-maquina', 'Desenvolvimento Máquina', M, 1, 12, 75, 30, 'Regule o assento com as pegadas na altura dos ombros.|Empurre até quase estender.|Volte devagar.', 'Encolher os ombros até as orelhas.'],
    ['arnold', 'Desenvolvimento Arnold', H, 1, 10, 90, 12, 'Comece com as palmas viradas para você.|Gire e empurre os halteres para cima.|Desça girando de volta.', 'Fazer rápido e perder o giro.'],
    ['elevacao-lateral', 'Elevação Lateral', H, 0, 12, 60, 8, 'Em pé, com os halteres ao lado do corpo.|Suba os braços até a altura dos ombros.|Desça devagar.', 'Jogar o corpo para subir o peso.'],
    ['elevacao-lateral-cabo', 'Elevação Lateral no Cabo', P, 0, 12, 60, 7.5, 'Fique de lado para a polia baixa.|Suba o braço até a altura do ombro.|Desça segurando o peso.', 'Subir acima do ombro e usar o trapézio.'],
    ['elevacao-frontal', 'Elevação Frontal', H, 0, 12, 60, 8, 'Segure os halteres à frente das coxas.|Suba até a altura dos ombros.|Desça com controle.', 'Inclinar o tronco para trás.'],
    ['crucifixo-inverso', 'Crucifixo Inverso', H, 0, 15, 60, 7, 'Sente e incline o tronco para a frente.|Abra os braços até a linha dos ombros.|Desça devagar.', 'Puxar com as costas em vez do ombro.'],
    ['face-pull', 'Face Pull', P, 0, 15, 60, 20, 'Ajuste a corda na altura do rosto.|Puxe até a testa, abrindo os cotovelos.|Volte devagar.', 'Usar carga demais e puxar com o corpo.'],
    ['encolhimento', 'Encolhimento', H, 0, 15, 60, 24, 'Segure os halteres ao lado do corpo.|Suba os ombros na direção das orelhas.|Segure um segundo e desça.', 'Girar os ombros.'],
    ['remada-alta', 'Remada Alta', B, 1, 12, 60, 25, 'Segure a barra com as mãos na largura dos ombros.|Puxe até a altura do peito, com os cotovelos altos.|Desça devagar.', 'Subir até o queixo e apertar o ombro.'],
  ],
  Bíceps: [
    ['rosca-direta', 'Rosca Direta Barra', B, 0, 10, 60, 30, 'Em pé, com os cotovelos junto ao corpo.|Suba a barra até a altura do peito.|Desça até quase estender.', 'Balançar o tronco.'],
    ['rosca-alternada', 'Rosca Alternada', H, 0, 12, 60, 12, 'Segure os halteres ao lado do corpo.|Suba um de cada vez, girando a palma para cima.|Desça devagar.', 'Levar o cotovelo para a frente.'],
    ['rosca-martelo', 'Rosca Martelo', H, 0, 12, 60, 14, 'Segure os halteres com as palmas frente a frente.|Suba sem girar o punho.|Desça com controle.', 'Usar impulso no começo.'],
    ['rosca-scott', 'Rosca Scott', B, 0, 10, 60, 20, 'Apoie bem os braços no banco.|Suba até a altura do queixo.|Desça devagar até quase estender.', 'Soltar o peso no fim da descida.'],
    ['rosca-concentrada', 'Rosca Concentrada', H, 0, 12, 60, 10, 'Sente e apoie o cotovelo na parte interna da coxa.|Suba o halter até o ombro.|Desça devagar.', 'Mexer o ombro para ajudar.'],
    ['rosca-cabo', 'Rosca no Cabo', P, 0, 12, 60, 25, 'De frente para a polia baixa.|Suba mantendo os cotovelos fixos.|Desça segurando o cabo.', 'Afastar os cotovelos do corpo.'],
    ['rosca-inclinada', 'Rosca Inclinada', H, 0, 10, 60, 10, 'Deite no banco inclinado com os braços soltos.|Suba os halteres sem mover os ombros.|Desça até alongar.', 'Levar os cotovelos para a frente.'],
    ['rosca-inversa', 'Rosca Inversa', B, 0, 12, 60, 15, 'Segure a barra com as palmas para baixo.|Suba até a altura do peito.|Desça devagar.', 'Dobrar os punhos.'],
  ],
  Tríceps: [
    ['triceps-frances', 'Tríceps Francês', H, 0, 12, 60, 14, 'Segure o halter acima da cabeça.|Desça atrás da nuca dobrando só o cotovelo.|Estenda até o alto.', 'Abrir os cotovelos.'],
    ['triceps-testa', 'Tríceps Testa', B, 0, 12, 60, 20, 'Deite com a barra acima do peito.|Dobre os cotovelos até perto da testa.|Estenda sem mover os ombros.', 'Mover o braço inteiro.'],
    ['triceps-corda', 'Tríceps Corda', P, 0, 12, 60, 20, 'De frente para a polia, com os cotovelos junto ao corpo.|Empurre a corda para baixo e abra no fim.|Suba até 90 graus.', 'Inclinar o corpo sobre a corda.'],
    ['triceps-barra', 'Tríceps na Polia', P, 0, 12, 60, 25, 'Segure a barra com as palmas para baixo.|Empurre até estender os braços.|Volte até 90 graus.', 'Deixar os cotovelos subirem.'],
    ['triceps-coice', 'Tríceps Coice', H, 0, 12, 60, 8, 'Incline o tronco com o cotovelo na altura das costas.|Estenda o braço para trás.|Volte devagar.', 'Balançar o braço inteiro.'],
    ['triceps-banco', 'Tríceps no Banco', C, 0, 12, 60, null, 'Apoie as mãos no banco atrás de você.|Desça o quadril até 90 graus no cotovelo.|Empurre até estender.', 'Afastar o quadril do banco.'],
    ['supino-fechado', 'Supino Fechado', B, 1, 10, 90, 40, 'Segure a barra na largura dos ombros.|Desça com os cotovelos perto do corpo.|Empurre até estender.', 'Fechar demais as mãos e forçar os punhos.'],
  ],
  Quadríceps: [
    ['agachamento', 'Agachamento Livre', B, 1, 10, 90, 70, 'Apoie a barra na parte alta das costas.|Desça levando o quadril para trás, com os joelhos na linha dos pés.|Suba empurrando o chão.', 'Deixar os joelhos caírem para dentro.'],
    ['agachamento-frontal', 'Agachamento Frontal', B, 1, 8, 120, 50, 'Apoie a barra na frente dos ombros com os cotovelos altos.|Desça com o tronco reto.|Suba sem baixar os cotovelos.', 'Inclinar o tronco e perder a barra.'],
    ['agachamento-goblet', 'Agachamento Goblet', K, 1, 12, 90, 20, 'Segure o peso junto ao peito.|Desça entre as pernas com o peito aberto.|Suba empurrando os calcanhares.', 'Tirar os calcanhares do chão.'],
    ['agachamento-livre-peso', 'Agachamento Peso do Corpo', C, 1, 20, 60, null, 'Pés na largura dos ombros e braços à frente.|Desça como se fosse sentar.|Suba até estender o quadril.', 'Dobrar as costas na descida.'],
    ['agachamento-sumo', 'Agachamento Sumô', K, 1, 12, 75, 20, 'Afaste bem os pés, com as pontas para fora.|Desça com o peso entre as pernas.|Suba apertando os glúteos.', 'Fechar os joelhos na subida.'],
    ['agachamento-salto', 'Agachamento com Salto', C, 1, 12, 60, null, 'Desça até meio agachamento.|Salte usando as pernas e os braços.|Caia macio, já dobrando os joelhos.', 'Cair com as pernas esticadas.'],
    ['bulgaro', 'Agachamento Búlgaro', H, 1, 10, 90, 12, 'Apoie o pé de trás no banco.|Desça até a coxa da frente ficar paralela ao chão.|Suba pelo calcanhar da frente.', 'Ficar perto demais do banco.'],
    ['hack', 'Hack Machine', M, 1, 10, 90, 60, 'Encoste bem as costas no apoio.|Desça até 90 graus ou um pouco mais.|Suba sem travar os joelhos.', 'Tirar a lombar do apoio.'],
    ['leg-press', 'Leg Press', M, 1, 12, 90, 120, 'Apoie os pés na largura dos ombros.|Desça até os joelhos chegarem perto do peito.|Empurre sem travar os joelhos.', 'Descer tanto que a lombar levanta.'],
    ['extensora', 'Cadeira Extensora', M, 0, 12, 60, 40, 'Ajuste o rolo acima dos pés.|Estenda as pernas e segure um segundo.|Desça devagar.', 'Dar chute para subir o peso.'],
    ['passada', 'Passada', H, 1, 12, 75, 10, 'Dê um passo longo à frente.|Desça o joelho de trás perto do chão.|Avance com a outra perna.', 'Passos curtos que jogam o joelho muito à frente.'],
    ['subida-banco', 'Subida no Banco', H, 1, 12, 75, 10, 'Apoie o pé inteiro na caixa.|Suba usando a perna de cima.|Desça devagar.', 'Dar impulso com a perna de baixo.'],
    ['cadeirinha', 'Cadeirinha na Parede', C, 0, 40, 45, null, 'Encoste as costas na parede.|Desça até 90 graus nos joelhos.|Segure respirando normalmente.', 'Apoiar as mãos nas coxas.', 's'],
    ['avanco-salto', 'Avanço com Salto', C, 1, 12, 60, null, 'Comece em posição de avanço.|Salte e troque as pernas no ar.|Caia macio e repita.', 'Cair com o joelho para dentro.'],
  ],
  Glúteos: [
    ['avanco', 'Avanço', H, 1, 12, 60, 10, 'Em pé, dê um passo à frente.|Desça até os dois joelhos dobrarem perto de 90 graus.|Volte empurrando o chão com a frente.', 'Inclinar demais o tronco.'],
    ['elevacao-pelvica', 'Elevação Pélvica', B, 1, 12, 90, 60, 'Apoie as costas no banco e a barra no quadril.|Suba até alinhar o tronco com as coxas.|Segure um segundo e desça.', 'Arquear a lombar no alto.'],
    ['ponte-gluteo', 'Ponte de Glúteo', C, 0, 15, 45, null, 'Deite com os joelhos dobrados.|Eleve o quadril apertando os glúteos.|Desça sem encostar de vez.', 'Empurrar com a ponta dos pés.'],
    ['coice-cabo', 'Coice no Cabo', P, 0, 15, 45, 10, 'Prenda o cabo no tornozelo.|Leve a perna para trás sem mover o tronco.|Volte devagar.', 'Arquear as costas para subir mais.'],
    ['abdutora', 'Cadeira Abdutora', M, 0, 15, 45, 40, 'Sente com as costas apoiadas.|Abra as pernas e segure um segundo.|Feche devagar.', 'Usar impulso.'],
    ['quatro-apoios', 'Glúteo Quatro Apoios', C, 0, 15, 45, null, 'Apoie mãos e joelhos no chão.|Suba uma perna até a linha do quadril.|Desça sem encostar o joelho.', 'Girar o quadril.'],
  ],
  Posterior: [
    ['terra', 'Levantamento Terra', B, 1, 8, 120, 80, 'Fique com a barra rente às canelas.|Peito aberto e costas retas, empurre o chão.|Suba até ficar em pé e desça pela mesma linha.', 'Arredondar as costas ao tirar do chão.'],
    ['terra-sumo', 'Terra Sumô', B, 1, 8, 120, 80, 'Afaste os pés e segure a barra por dentro das pernas.|Suba com o tronco mais reto.|Desça controlando.', 'Subir o quadril antes dos ombros.'],
    ['stiff', 'Stiff', B, 1, 10, 90, 50, 'Em pé, com os joelhos pouco dobrados.|Leve o quadril para trás e desça a barra rente às pernas.|Suba apertando os glúteos.', 'Dobrar as costas para descer mais.'],
    ['bom-dia', 'Bom Dia', B, 1, 10, 90, 30, 'Apoie a barra nas costas.|Incline o tronco levando o quadril para trás.|Volte com as costas retas.', 'Usar carga alta antes de dominar o movimento.'],
    ['flexora', 'Mesa Flexora', M, 0, 12, 60, 35, 'Deite com o rolo acima dos calcanhares.|Dobre os joelhos até o rolo chegar perto do glúteo.|Desça devagar.', 'Tirar o quadril do banco.'],
    ['flexora-sentada', 'Cadeira Flexora', M, 0, 12, 60, 40, 'Sente e prenda as coxas no apoio.|Dobre os joelhos puxando o rolo para baixo.|Volte devagar.', 'Soltar o peso na volta.'],
    ['swing', 'Kettlebell Swing', K, 1, 15, 60, 16, 'Leve o peso entre as pernas com as costas retas.|Projete o quadril para a frente com força.|Deixe o peso subir até o peito e volte.', 'Subir o peso com os braços.'],
  ],
  Panturrilha: [
    ['panturrilha', 'Panturrilha em Pé', H, 0, 15, 45, 30, 'Apoie a ponta dos pés em um degrau.|Suba o máximo que conseguir.|Desça até alongar.', 'Fazer rápido e com pouca amplitude.'],
    ['panturrilha-sentada', 'Panturrilha Sentada', M, 0, 15, 45, 30, 'Sente com o apoio sobre os joelhos.|Suba os calcanhares e segure.|Desça até alongar.', 'Quicar embaixo.'],
    ['panturrilha-leg', 'Panturrilha no Leg Press', M, 0, 15, 45, 80, 'Apoie só a ponta dos pés na plataforma.|Empurre com os tornozelos.|Volte até alongar, com os joelhos firmes.', 'Dobrar os joelhos durante a série.'],
  ],
  Abdômen: [
    ['prancha', 'Prancha', C, 0, 45, 45, null, 'Apoie os antebraços sob os ombros.|Alinhe cabeça, quadril e calcanhares.|Segure com a barriga firme.', 'Deixar o quadril cair ou subir.', 's'],
    ['prancha-lateral', 'Prancha Lateral', C, 0, 30, 45, null, 'Apoie um antebraço e a lateral do pé.|Suba o quadril até a linha reta.|Segure e troque de lado.', 'Girar o tronco para a frente.', 's'],
    ['abdominal', 'Abdominal Supra', C, 0, 20, 45, null, 'Deite com os joelhos dobrados.|Tire os ombros do chão soltando o ar.|Desça devagar.', 'Puxar o pescoço com as mãos.'],
    ['abdominal-infra', 'Abdominal Infra', C, 0, 15, 45, null, 'Deite com as pernas estendidas.|Suba as pernas até tirar o quadril do chão.|Desça sem encostar os pés.', 'Descolar a lombar na descida.'],
    ['elevacao-pernas-barra', 'Elevação de Pernas na Barra', C, 0, 12, 60, null, 'Pendure na barra com os braços estendidos.|Suba as pernas até a altura do quadril.|Desça sem balançar.', 'Usar o balanço do corpo.'],
    ['bicicleta', 'Abdominal Bicicleta', C, 0, 20, 45, null, 'Deite com as mãos ao lado da cabeça.|Leve o cotovelo ao joelho contrário.|Alterne sem pressa.', 'Fazer rápido demais e puxar o pescoço.'],
    ['russo', 'Giro Russo', A, 0, 20, 45, 5, 'Sente com o tronco inclinado para trás.|Gire levando o peso de um lado ao outro.|Mantenha o abdômen firme.', 'Mexer só os braços.'],
    ['canivete', 'Abdominal Canivete', C, 0, 12, 60, null, 'Deite com braços e pernas estendidos.|Suba tronco e pernas ao mesmo tempo.|Desça sem relaxar.', 'Usar impulso dos braços.'],
    ['escalador', 'Escalador', C, 0, 30, 45, null, 'Comece em posição de flexão.|Traga um joelho por vez na direção do peito.|Alterne rápido com o quadril baixo.', 'Subir o quadril.', 's'],
    ['roda-abdominal', 'Roda Abdominal', A, 0, 10, 60, null, 'De joelhos, segure a roda sob os ombros.|Role à frente até onde a lombar aguentar reta.|Volte puxando com o abdômen.', 'Deixar a lombar afundar.'],
    ['abdominal-cabo', 'Abdominal no Cabo', P, 0, 15, 45, 25, 'Ajoelhe de costas para a polia alta.|Enrole o tronco levando os cotovelos às coxas.|Volte devagar.', 'Sentar nos calcanhares em vez de enrolar.'],
  ],
  Cardio: [
    ['corrida', 'Corrida Contínua', C, 0, 30, 0, null, 'Comece devagar nos primeiros minutos.|Corra em um ritmo em que dá para conversar.|Termine caminhando.', 'Sair rápido demais.', 'min'],
    ['caminhada', 'Caminhada', C, 0, 30, 0, null, 'Mantenha o tronco reto e os braços soltos.|Ande em passo firme.|Aumente a inclinação antes da velocidade.', 'Segurar na esteira.', 'min'],
    ['cardio', 'Polichinelo', C, 0, 40, 30, null, 'Em pé, com os braços ao lado do corpo.|Salte abrindo pernas e braços.|Volte e repita no ritmo.', 'Cair com o pé inteiro.', 's'],
    ['burpee', 'Burpee', C, 1, 12, 60, null, 'Agache e apoie as mãos no chão.|Leve os pés para trás e volte.|Salte com os braços para cima.', 'Deixar o quadril cair na prancha.'],
    ['corda', 'Pular Corda', A, 0, 60, 45, null, 'Gire a corda com os punhos.|Salte baixo, na ponta dos pés.|Mantenha o ritmo constante.', 'Saltar alto demais.', 's'],
    ['bike', 'Bicicleta', M, 0, 20, 0, null, 'Ajuste o banco na altura do quadril.|Pedale em ritmo constante.|Termine com dois minutos leves.', 'Banco baixo, que força o joelho.', 'min'],
    ['remo', 'Remo Ergômetro', M, 1, 10, 0, null, 'Empurre com as pernas primeiro.|Incline o tronco e puxe até a barriga.|Volte na ordem contrária.', 'Puxar só com os braços.', 'min'],
    ['eliptico', 'Elíptico', M, 0, 20, 0, null, 'Mantenha o tronco reto.|Empurre e puxe com braços e pernas.|Varie a resistência.', 'Apoiar o peso nas mãos.', 'min'],
    ['salto-caixa', 'Salto na Caixa', A, 1, 10, 75, null, 'Agache um pouco e balance os braços.|Salte e caia macio com o pé inteiro na caixa.|Desça andando.', 'Escolher uma caixa alta demais.'],
    ['joelho-alto', 'Joelho Alto', C, 0, 30, 30, null, 'Corra parado com o tronco reto.|Suba os joelhos até a altura do quadril.|Use os braços para manter o ritmo.', 'Inclinar o corpo para trás.', 's'],
  ],
  Mobilidade: [
    ['alongamento', 'Alongamento Final', C, 0, 60, 0, null, 'Fique em pé e respire fundo.|Leve um braço por cima da cabeça e incline para o lado.|Troque sem forçar.', 'Alongar até sentir dor.', 's'],
    ['posterior-pe', 'Alongamento de Posterior', C, 0, 40, 0, null, 'Em pé, com os joelhos soltos.|Desça as mãos na direção dos pés.|Segure respirando.', 'Balançar para descer mais.', 's'],
    ['gato-vaca', 'Gato e Vaca', C, 0, 40, 0, null, 'Apoie mãos e joelhos no chão.|Arredonde as costas soltando o ar.|Abra o peito puxando o ar.', 'Fazer rápido demais.', 's'],
    ['flexor-quadril', 'Flexor do Quadril', C, 0, 40, 0, null, 'Apoie um joelho no chão.|Leve o quadril para a frente.|Segure e troque a perna.', 'Arquear a lombar.', 's'],
    ['cobra', 'Cobra', C, 0, 30, 0, null, 'Deite de barriga para baixo.|Empurre o chão e abra o peito.|Mantenha o quadril no chão.', 'Subir os ombros até as orelhas.', 's'],
    ['crianca', 'Postura da Criança', C, 0, 45, 0, null, 'Ajoelhe e sente nos calcanhares.|Estenda os braços à frente.|Respire fundo.', 'Forçar os joelhos.', 's'],
    ['borboleta', 'Borboleta', C, 0, 45, 0, null, 'Sente e junte as solas dos pés.|Deixe os joelhos descerem.|Mantenha as costas retas.', 'Empurrar os joelhos com força.', 's'],
  ],
};

export const EXERCISES: CatalogExercise[] = Object.entries(BY_MUSCLE).flatMap(([muscle, lines]) =>
  lines.map(([key, name, equip, compound, reps, restSec, kg, steps, mistake, unit]) => ({ key, name, muscle, equip, compound: !!compound, reps, restSec, kg, steps: steps.split('|'), mistake, unit })));
export const EQUIPS: Equip[] = [B, H, M, P, C, K, A];
