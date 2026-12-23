# Efeitos de impacto: mel caindo, produto girando, paralaxe e texto que escorre

Quatro efeitos que vieram do site conceito da Vigor, em rodadas reais de ajuste.
Os dois primeiros usam **vídeo gerado por IA**: só entram se a pessoa pedir
(lei 6), com o preço mostrado antes e **um vídeo de teste** primeiro. Os dois
últimos não usam vídeo.

A regra que vale para os quatro: **o vídeo nunca entra solto por cima da foto.**
O modelo de vídeo devolve o produto um pouco menor e deslocado (cerca de 1,5%),
mesmo quando o primeiro e o último quadro são fixos. Solto, o produto "pula" na
hora em que o vídeo entra e sai. Tudo abaixo existe para evitar esse pulo.

## 1. Animação que acompanha a rolagem (o mel caindo no pote)

O vídeo vira um **flipbook**: cortado em fotos, e quem escolhe a foto é a rolagem.
Desceu, o mel cai; subiu, ele volta.

1. **Foto de partida.** Use a foto do produto que já está no site. Se o efeito
   precisa de um "antes" (o pote sem mel), gere essa versão como **edição** da
   foto do site no Nano Banana 3, nunca do zero.
2. **Gerar o vídeo** (Seedance, Kling ou outro modelo que aceite primeiro e
   último quadro): primeiro quadro = foto "antes"; último quadro = foto
   "depois". Câmera parada, mesmo fundo, mesma luz, sem mãos e sem objetos
   novos. Comece pelo modo rascunho ou na resolução baixa, se a ferramenta
   tiver.
3. **Cortar em quadros**: `ffmpeg -i video.mp4 -vf fps=24 quadros/q%03d.png`.
4. **Alinhar à foto.** Meça a escala e o deslocamento do produto no 1º quadro
   em relação à foto do site e aplique em todos. Confira sobrepondo o 1º quadro
   e a foto: a borda tem que coincidir.
5. **Guardar só o que muda** (o mel e a superfície), sem fundo, em WebP leve.
6. **No site**: desenhe os quadros num `<canvas>` posicionado exatamente sobre
   a foto. Um trecho da rolagem (a seção com o produto grande e parado) vira o
   relógio: `quadro = progresso × total`. Carregue os quadros antes de a seção
   entrar na tela.

Regras de cena: o produto fica **parado e grande** enquanto a ação acontece; o
que cai **nasce no alto da tela**, nunca no meio do fundo; o texto fica preso
ao lado; nada de tela vazia.

## 2. Produto girando sem fundo ("efeito 3D")

O produto dá uma girada leve quando a página abre. É vídeo recortado, não modelo 3D.
Num teste, o modelo 3D saiu pior: o produto deformou e o rótulo duplicou.

1. **Quadro de partida.** Ponha a foto do produto num quadro quadrado de **fundo
   liso de uma cor só**, que contraste com o produto. Guarde a posição exata
   (x, y, largura) da foto nesse quadro.
2. **Gerar o vídeo** com **primeiro quadro = último quadro = esse quadro**,
   2 a 3 s, sem som, formato 1:1. Pedido em inglês funciona melhor:
   > Product shot. The [product] turns slowly on its own vertical axis, like on
   > a turntable: it rotates about 25 degrees to the left so the printed label
   > slides around the curved side, then smoothly turns back to face the camera
   > exactly as in the first frame. The [product] stays in the same place and
   > the same size, it does not move, tilt, bounce or zoom. Locked-off static
   > camera, same studio lighting, same plain [cor] background. The printed
   > label stays sharp and legible the whole time. No hands, no other objects,
   > no text added.
3. **Tirar o fundo de cada quadro.** Há dois caminhos, e a pessoa escolhe:
   - um removedor de fundo de vídeo pronto (rápido, mas costuma deixar contorno
     na borda);
   - uma IA de recorte rodando no computador. Por exemplo, `rembg` com um
     modelo BiRefNet (`pip install rembg`); com placa de vídeo é rápido. Deixa
     a borda limpa, na mesma nitidez da foto.

   Corte cada quadro pela posição guardada no passo 1, para o contorno do vídeo
   coincidir com o da foto.
4. **Conferir a borda sobre um fundo amarelo.** É onde qualquer resto de fundo
   ou contorno escuro aparece. Corrija antes de montar.
5. **Fluidez (opcional)**: 60 quadros por segundo com
   `ffmpeg -i giro.mp4 -vf "minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:vsbmc=1" giro-60.mp4`.
6. **Arquivo do site**: WebM com transparência (VP9 com alfa) para Chrome, Edge e
   Firefox, mais uma sequência de quadros WebP para o Safari. Toque uma vez,
   cerca de 1 s depois de a página abrir, só com a página no topo.
7. **Esconda a foto durante o giro.** Se não esconder, o produto parado aparece
   atrás do vídeo. Use `!important` se outra regra de CSS for mais específica.
   Peça um print do MEIO do giro para conferir.

## 3. Paralaxe com profundidade e sombra na parede (sem vídeo)

O que está perto da câmera anda mais, e o que está longe anda menos.

- Guarde a posição do mouse em duas variáveis no `<html>` (`--mx` e `--my`, de
  -1 a 1). Cada objeto solto recebe uma profundidade `--d` e se desloca
  `--mx × --d` pixels.
- Objetos perto da câmera: maiores, andam mais, levemente desfocados. Objetos
  do fundo quase não se mexem. O produto principal mexe pouco.
- **Sombra na parede**: uma cópia escura e desfocada do objeto, deslocada no
  sentido oposto à luz. Ela anda **um quarto** do que o objeto anda, como se a
  luz estivesse longe. Quanto mais longe da parede o objeto estiver, mais
  deslocada fica a sombra.
- Ingrediente solto vale mais **grão por grão**, espalhado pela cena, do que em
  punhados num canto. Peça a folha de grãos ao Nano Banana 3 e recorte cada grão.
- No celular e com "reduzir movimento", tudo fica parado no lugar.

## 4. Texto revelado pela rolagem (a palavra com iogurte escorrendo)

Se você pede para a IA criar a palavra já coberta, ela redesenha as letras e o
resultado nunca encaixa na palavra do site. O caminho certo:

1. Desenhe a palavra **na fonte exata do site**, do mesmo tamanho, numa imagem
   com fundo transparente. Pode ser um print do próprio site.
2. Peça ao Nano Banana 3 só para **adicionar** a cobertura por cima: "Cover only
   the top of the letters with thick [iogurte/chocolate/mel] dripping down, do
   not change the letters, keep the exact same font, size and position."
3. Confira o encaixe sobrepondo à palavra do site. Ele tem que bater pixel a
   pixel.
4. No site, a imagem fica por cima da palavra e é revelada de cima para baixo
   com `clip-path` conforme a pessoa rola. Comece quando a palavra entra na
   tela e termine pouco antes do fim da página.

Coloque o efeito **onde a tela está limpa**, como o rodapé ou o fecho. No topo,
junto com o produto, ele polui a primeira impressão.

## Como conferir

Além do `verificar.mjs` (ele avisa quando há `<video>` na página, o que é esperado
neste caso), tire prints em três momentos de cada efeito: começo, meio e fim.
O produto não pode pular, não pode aparecer duplicado e não pode mostrar fundo
na borda.
