# 🕹️ Arcade World — Portal Retrô

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Projeto educacional](https://img.shields.io/badge/Projeto-Oficina%20de%20Vibe%20Coding-39a14a?style=flat-square)

Portal de jogos clássicos com estética de fliperama, cores neon e interface adaptada para computadores e dispositivos móveis.

Desenvolvido na **Oficina de Vibe Coding e Desenvolvimento de Software**, da Escola Cidadã Integral Técnica José Bronzeado Sobrinho, em Remígio – PB, sob orientação do professor **Kaymmi Nunes**, em 2026.

## 🎯 Objetivo

Explorar conceitos de lógica de programação, desenvolvimento web e interação com o usuário por meio da criação de um portal recreativo de minijogos. O projeto integra criatividade, resolução de problemas e inteligência artificial como apoio ao desenvolvimento.

## 🎮 Catálogo de jogos

| Jogo | Modalidade | Objetivo |
| --- | --- | --- |
| Cobrinha com Carinha | Individual ou 2 jogadores locais | Coletar frutas, crescer e evitar colisões. |
| Campo Minado | Individual | Revelar as casas seguras e marcar as minas. |
| Pong Neon | Contra o computador ou 2 jogadores locais | Rebater a bola e alcançar sete pontos. |
| Memória Arcade | Individual ou 2 jogadores locais | Encontrar os pares de símbolos. |
| Jogo da Velha | Contra o computador ou 2 jogadores locais | Alinhar três símbolos iguais. |
| Xadrez Arcade | 2 jogadores locais | Vencer por xeque-mate, utilizando as regras implementadas. |

## ✨ Funcionalidades

- Catálogo interativo com seis jogos e ilustrações em SVG.
- Mascote Mantis, que apresenta dicas e mensagens durante a navegação.
- Interface inspirada em fliperamas retrô.
- Controles por teclado, mouse e toque, conforme o jogo.
- Modos individuais, contra o computador e multiplayer local, conforme o jogo.
- Placar, cronômetro e opções de partida quando aplicáveis.
- Painel de regras e instruções de controle.
- Reinício de partidas e retorno ao catálogo.

> O multiplayer é local, no mesmo dispositivo. O xadrez possui uma implementação simplificada: promoção automática para rainha, xeque, xeque-mate e afogamento; não contempla todas as regras oficiais, como roque e en passant.

## 🛠️ Tecnologias

| Tecnologia | Aplicação |
| --- | --- |
| HTML5 | Estrutura das páginas e dos elementos de interface. |
| CSS3 | Estética neon, animações e adaptação a diferentes telas. |
| JavaScript | Motor de jogos, eventos, regras, pontuações e manipulação do DOM. |
| Canvas API | Renderização dos jogos Cobrinha e Pong. |
| SVG | Mascote e ilustrações dos cartuchos. |
| Google Fonts | Tipografias Chakra Petch e Press Start 2P. |
| GitHub | Versionamento e disponibilização do código-fonte. |

## 📂 Estrutura do projeto

```text
Vibe-Coding-J.T/
├── CSS/
│   └── style.css
├── JS/
│   └── script.js
├── index.html
└── README.md
```

O objeto `ArcadeCore` gerencia o catálogo, a abertura dos jogos, o placar e a limpeza da partida anterior. Cada jogo possui sua própria função de inicialização (`mountSnake`, `mountMinesweeper`, `mountPong`, `mountMemoryGame`, `mountTicTacToe` e `mountChess`).

## 🚀 Como executar

O projeto não exige instalação de bibliotecas, backend ou banco de dados.

1. Clone o repositório:

   ```bash
   git clone https://github.com/Teaguuu/Vibe-Coding-J.T.git
   cd Vibe-Coding-J.T
   ```

2. Abra o arquivo `index.html` no navegador ou, opcionalmente, inicie um servidor local com Python:

   ```bash
   python -m http.server 8000
   ```

3. Caso utilize o servidor, acesse [http://localhost:8000](http://localhost:8000).
4. Escolha um cartucho e siga as instruções de controle na tela.

As fontes externas dependem de conexão com a internet; os jogos não exigem uma API de terceiros.

## 📱 Controles

- **Cobrinha:** WASD, setas direcionais ou botões de toque.
- **Pong:** W/S, setas para cima e para baixo ou botões de toque.
- **Campo Minado:** clique ou toque para revelar casas; clique direito ou modo bandeira para marcar minas.
- **Memória, Jogo da Velha e Xadrez:** clique ou toque nos elementos do jogo.

## 💡 Contexto pedagógico

A Oficina de Vibe Coding e Desenvolvimento de Software propõe a utilização de IA generativa como ferramenta de apoio à criação de aplicações, estimulando a formulação de prompts, a análise de código, a experimentação e a revisão das soluções produzidas.

O Arcade World exemplifica a aplicação de conceitos de algoritmos, condicionais, estruturas de repetição, funções, arrays, matrizes, eventos e gerenciamento de estado em um produto digital interativo.

## 🔧 Possíveis melhorias

- Aprimorar a acessibilidade e a navegação por teclado.
- Adicionar testes automatizados das regras dos jogos.
- Modularizar os minijogos em arquivos JavaScript independentes.
- Completar as regras oficiais do xadrez.
- Adicionar histórico de pontuações e novos minijogos.

## 👨‍💻 Créditos

- **Desenvolvimento:** [Teaguuu](https://github.com/Teaguuu).
- **Professor orientador:** Kaymmi Nunes.
- **Oficina:** Vibe Coding e Desenvolvimento de Software.
- **Instituição:** ECIT José Bronzeado Sobrinho — Remígio/PB.
- **Ano:** 2026.

Projeto desenvolvido para fins educacionais e recreativos. O repositório não apresenta uma licença de software declarada.

---

**ECIT José Bronzeado Sobrinho • Oficina de Vibe Coding e Desenvolvimento de Software • 2026**
