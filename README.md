<div align="center">

# Matiz

**Monte um sistema de cores acessível: escalas em OKLCH, contraste WCAG e APCA, tokens para claro e escuro e exportação para código e Figma.**

![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Storybook](https://img.shields.io/badge/Storybook-FF4785?style=flat-square&logo=storybook&logoColor=white)
[![CI](https://github.com/betobelch/matiz/actions/workflows/ci.yml/badge.svg)](https://github.com/betobelch/matiz/actions/workflows/ci.yml)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue?style=flat-square)](LICENSE)

🇧🇷 Português · [🇺🇸 English](README.en.md)

</div>

![Matiz em uso: a cor base e a curva mudam, a prévia acompanha, depois aparecem o modo escuro, a matriz de contraste e a exportação](docs/matiz.gif)

**[Abrir o Matiz](https://any.bittracos.workers.dev/demos/matiz/)**: roda inteiro no navegador, sem cadastro.

## O problema

Uma marca costuma chegar com uma ou duas cores. A interface precisa de dezenas: fundos, bordas, textos, estados de erro e sucesso, tudo no claro e no escuro. Escolher uma a uma gera tons desiguais, texto difícil de ler e um verde e um vermelho que parte das pessoas não distingue. E o resultado ainda precisa chegar igual ao código e ao Figma.

## A solução

- **Escalas de 11 tons** a partir de uma cor em HEX, RGB, HSL ou OKLCH, com curva de luminosidade, saturação nas pontas, rotação de matiz e ajuste manual de cada tom.
- **Contraste em WCAG 2.2 e APCA**, numa matriz com todos os pares de tons, e pares recomendados para cada uso.
- **Daltonismo:** quatro simulações sobre a tela inteira e aviso quando duas cores de estado se confundem.
- **Prévia** em três telas (painel, produto e celular), no claro e no escuro. Um clique em qualquer peça mostra os tokens dela.
- **28 tokens semânticos** com escolha automática, que você pode trocar em cada modo.
- **Exportação** para CSS, Tailwind CSS 4, W3C Design Tokens, variáveis do Figma, SCSS e TypeScript. Há um exemplo de cada em [examples/](examples).
- **Cores a partir de uma imagem:** de 3 a 6 cores de um logo ou foto. A imagem nunca sai do navegador.
- **Desfazer e refazer sem limite**, paletas salvas, link que guarda a paleta e atalhos de teclado (tecla `?`).

## Tecnologias

- **React 19** e **TypeScript** estrito, com **Vite 8**.
- **Zustand** para o estado, com histórico próprio que junta um arraste inteiro num só passo.
- **Web Workers** para a matriz de contraste e a leitura de imagens.
- **Vitest**, **Testing Library**, **Playwright**, **axe** e **Storybook**.

### Arquitetura

```text
packages/cor/      cálculos puros, sem React, sem DOM e sem dependências
  src/             conversões, gamut, escala, contraste, daltonismo, tokens, extração
src/
  estado/          paleta, histórico e preferências
  features/        escalas, contraste, prévia, tokens, exportação, extração, trabalho
  ui/              componentes da interface, com histórias no Storybook
e2e/               testes no navegador, sobre o build de produção
examples/          arquivos exportados pela própria ferramenta
```

A paleta guarda só as escolhas da pessoa. Escalas e tokens são sempre calculados a partir dela, então desfazer, abrir um link e carregar uma paleta salva passam pelo mesmo caminho. A prévia recebe as cores por variáveis CSS, sem recriar componentes durante um arraste.

### Por que OKLCH

Em HSL, um amarelo e um azul com a mesma "luminosidade" têm claridades muito diferentes para os olhos. No OKLCH, a mesma luminosidade parece igual em qualquer matiz. Por isso uma única curva serve para todas as escalas, e o tom 500 de uma cor tem peso parecido com o 500 de outra.

### Por que APCA, além do WCAG

O WCAG 2.2 é a referência usada em normas e auditorias, por isso é ele que decide se um par passa. A fórmula dele, porém, superestima o contraste entre cores escuras. O APCA considera qual cor é o texto e qual é o fundo e ajuda a escolher melhor no modo escuro. Ele ainda não faz parte de uma norma: aqui serve de segunda opinião.

### Decisões

- **A cor base não muda.** A escala passa exatamente pela cor da marca, no tom mais próximo dela. Dá para desligar.
- **Cor que não cabe em sRGB** perde saturação, mantendo o matiz e quase toda a luminosidade, e a tela avisa. A versão Display P3 pode ir no CSS.
- **As cores de estado se separam também na luminosidade**, para continuarem diferentes nas três dicromacias.
- **A ferramenta é neutra.** A única cor da interface é a primária que está sendo editada, para não atrapalhar o julgamento.

## Como rodar

Precisa do Node.js 22 ou mais novo.

```bash
git clone https://github.com/betobelch/matiz.git
cd matiz
npm install
npm run dev
```

| Comando                              | O que faz                                   |
| ------------------------------------ | ------------------------------------------- |
| `npm test`                           | Testes dos cálculos e da interface          |
| `npm run test:cobertura`             | Os mesmos testes, com cobertura             |
| `npm run build && npm run e2e`       | Testes no Chrome, sobre o build de produção |
| `npm run lint` e `npm run typecheck` | ESLint, Prettier e tipos                    |
| `npm run storybook`                  | Componentes isolados                        |
| `npm run exemplos`                   | Gera `examples/` de novo                    |
| `npm run medir`                      | Mede o arraste dos controles                |

O build é estático e funciona na raiz de um domínio ou numa subpasta. A política de segurança está em `public/_headers`.

## Resultado

- **135 testes** dos cálculos e da interface, com **81% de cobertura** de instruções, e **21 testes de ponta a ponta**, com axe nos temas claro e escuro.
- **Conversões** conferidas com a biblioteca culori em 2.000 cores, e **APCA** com o pacote oficial `apca-w3` em 5.000 pares.
- **Pares recomendados** dentro do WCAG nos dois modos para 1.500 cores primárias.
- **Exportação** conferida com o compilador do Tailwind, o do Sass, o do TypeScript em modo estrito e o esquema oficial do W3C Design Tokens.

Arraste dos controles por 3 segundos, com o React medido pelo React Profiler:

| Cenário                                | CPU           | Quadros por segundo | Quadro p95 (ms) | React, mediana (ms) | React, p95 (ms) |
| -------------------------------------- | ------------- | ------------------- | --------------- | ------------------- | --------------- |
| Matiz da cor base, com a prévia aberta | normal        | 174,7               | 5,7             | 0,9                 | 1,7             |
| Ponto da curva, com a prévia aberta    | normal        | 179,3               | 5,7             | 0,4                 | 0,7             |
| Matiz da cor base, com a matriz aberta | normal        | 115,6               | 16,8            | 1,5                 | 2,8             |
| Matiz da cor base, com a prévia aberta | 4x mais lenta | 36,1                | 94,4            | 9,9                 | 16,0            |
| Ponto da curva, com a prévia aberta    | 4x mais lenta | 51,7                | 88,9            | 5,2                 | 12,6            |
| Matiz da cor base, com a matriz aberta | 4x mais lenta | 38,9                | 111,2           | 9,2                 | 13,1            |

Medido em 26/12/2026 num notebook com Core i5-11400H e Chrome 159. Os quadros vêm do build de produção; os tempos do React, de um build igual com o Profiler ligado. Com a CPU quatro vezes mais lenta, o arraste fica abaixo de 60 quadros por segundo.

## Limitações

- **O arquivo do Figma não foi importado no Figma.** Ele segue o formato da API de variáveis e a estrutura é conferida em teste, mas a importação depende da API ou de um plugin.
- As simulações de daltonismo representam a ausência total de um tipo de cone. A maioria das pessoas daltônicas tem uma forma mais leve.
- A distância que define se duas cores se confundem (0,08 em OKLab) é uma escolha deste projeto, não de uma norma.
- Sem percepção de cor (acromatopsia), cores de estado podem se confundir. A ferramenta avisa; use também ícone ou texto.
- As paletas salvas ficam só naquele navegador.
- A interface está em português.

**Próximas versões:** plugin do Figma, escalas de tipografia e espaçamento, e edição em conjunto.

## Referências

- [CSS Color Module Level 4](https://www.w3.org/TR/css-color-4/): conversões e ajuste ao gamut
- [Oklab](https://bottosson.github.io/posts/oklab/), de Björn Ottosson
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/): luminância relativa e razão de contraste
- [apca-w3](https://github.com/Myndex/apca-w3): APCA 0.0.98G-4g
- [Machado, Oliveira e Fernandes (2009)](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html): protanopia, deuteranopia e tritanopia
- Fritsch e Carlson (1980), _Monotone Piecewise Cubic Interpolation_: a curva de luminosidade
- [Design Tokens Format Module 2025.10](https://www.designtokens.org/tr/2025.10/format/)
- [API de variáveis do Figma](https://developers.figma.com/docs/rest-api/variables-endpoints/)

## Licença

[MIT](LICENSE). As telas de prévia usam marcas e dados fictícios.

---

Feito por **Roberto Belchior** · [Bit & Traço](https://any.bittracos.workers.dev)
