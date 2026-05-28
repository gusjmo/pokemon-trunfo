# ⚡ Pokémon Super Trunfo

Jogo de cartas Super Trunfo com Pokémon, desenvolvido em HTML, CSS e JavaScript puro. Sem frameworks, sem dependencias, sem instalação — abre direto no navegador.

---

## Sobre o Projeto

O clássico jogo de cartas Super Trunfo ganhou uma versão Pokémon. A cada rodada, o jogador e o oponente recebem um Pokémon aleatório buscado em tempo real da PokéAPI. O jogador escolhe um atributo (HP, Ataque, Defesa, etc.) e o maior valor vence a rodada. Ao final de 10 rodadas, o jogo exibe um ranking de desempenho.

---

## Funcionalidades

- **2 modos de jogo**
  - `vs CPU` — Jogue contra a inteligência artificial
  - `vs Player` — Multiplayer local no mesmo dispositivo (PvP)

- **3 níveis de dificuldade da IA**
  - `Facil` — A CPU escolhe o atributo aleatoriamente
  - `Medio` — A CPU escolhe o seu melhor atributo
  - `Dificil` — A CPU analisa os Pokémon de ambos e escolhe o atributo com maior vantagem

- **Timer de 10 segundos por rodada** — Se o tempo acabar, uma escolha aleatória é feita automaticamente

- **Sons dos Pokémon** — O cry (grito) do vencedor é reproduzido ao final de cada rodada

- **Ranking de desempenho final**
  - `S` — Lendário! (90% ou mais de vitórias)
  - `A` — Excelente! (70%+)
  - `B` — Bom jogo! (50%+)
  - `C` — Pode melhorar (30%+)
  - `D` — Treine mais!

- **Efeito de confete** ao vencer a partida

- **Histórico visual de rodadas** — Barra de progresso mostrando V (vitória), D (derrota) e E (empate)

- **Cartas com visual dinâmico** — A cor da carta muda conforme o tipo do Pokémon (Fogo, Água, Elétrico, etc.)

- **Cartas reveladas com animação** — Os stats do oponente ficam ocultos e são revelados após a escolha

---

## Tecnologias Utilizadas

| Tecnologia | Uso |
|---|---|
| HTML5 | Estrutura do jogo |
| CSS3 | Estilização, animações e responsividade |
| JavaScript (ES6+) | Lógica do jogo, IA, timer, confete |
| PokéAPI | Busca de dados e imagens dos Pokémon em tempo real |
| Canvas API | Efeito de confete na tela de vitória |
| Web Audio API | Reprodução dos cries dos Pokémon |

---

## Como Jogar

1. Abra o arquivo `pokemon-trunfo.html` no navegador
2. Escolha o modo de jogo: **vs CPU** ou **vs Player**
3. Digite os nomes dos jogadores
4. Se jogar vs CPU, escolha a dificuldade
5. Clique em **Comecar partida**
6. A cada rodada, escolha um atributo para comparar
7. O maior valor vence a rodada
8. Após 10 rodadas, veja seu ranking final!

---

## Atributos Disputados

| Atributo | Descricao |
|---|---|
| HP | Pontos de vida |
| Ataque | Forca de ataque físico |
| Defesa | Resistência a ataques físicos |
| Atq. Esp. | Forca de ataque especial |
| Def. Esp. | Resistência a ataques especiais |
| Velocidade | Quem age primeiro em batalha |

---

## Pool de Pokémon

O jogo usa um pool curado de 40 Pokémon icônicos de diversas gerações, incluindo lendários e starters. A cada partida, 20 são sorteados aleatoriamente, garantindo partidas sempre diferentes.

---

## Estrutura do Projeto

```
pokemon-trunfo/
|-- pokemon-trunfo.html   # Estrutura e telas do jogo
|-- pokemon-trunfo.css    # Estilos, animacoes e temas por tipo
|-- pokemon-trunfo.js     # Logica, IA, timer, API e confete
```

---

## Autor

Feito por **Gustavo Oliveira** — [github.com/gusjmo](https://github.com/gusjmo)

---

> Projeto desenvolvido como parte do portfólio de desenvolvimento web. Dados dos Pokémon fornecidos pela [PokéAPI](https://pokeapi.co).
