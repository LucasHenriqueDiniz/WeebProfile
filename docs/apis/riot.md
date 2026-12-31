# Riot API (League of Legends)

Usada pelo plugin `league_of_legends` (`weeb-plugins/src/plugins/league_of_legends/services/`).

A chave é da aplicação (`RIOT_API_KEY`, secret do Worker do gerador; o usuário não informa nada). Vai só no header `X-Riot-Token`: nunca na URL, em log ou em mensagem de erro.

## Estado: "Em breve"

A Riot proíbe produto público com chave de desenvolvimento ou pessoal ([portal](https://developer.riotgames.com/docs/portal)). Até sair a chave de produção, o plugin aparece no site como "Em breve" e nenhuma seção dele entra num card. O gerador de produção fica sem `RIOT_API_KEY`: não ponha nele uma das outras chaves para testar.

Quando a chave de produção sair:

1. `pnpm exec wrangler secret put RIOT_API_KEY`, em `svg-generator/`.
2. Tirar `league_of_legends` de `SUSPENDED_PLUGINS` e de `COMING_SOON` (`weeb-dashboard/lib/plugins/suspended.ts`) e a razão dele nos três `translation.json`. Tirar também o "(coming soon)" do `README.md`.
3. Devolver o card à parede do login: `league_of_legends: "mastery"` em `scripts/build-live-cards.mjs`, rodar o script e pôr a altura em `lib/landing/wall.ts`.

## Endpoints

| O que               | Caminho                                                                                                 | Host                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Conta pelo Riot ID  | `/riot/account/v1/accounts/by-riot-id/{gameName}/{tagLine}`                                             | cluster `americas`, `asia` ou `europe` (não existe em `sea`) |
| Servidor do jogador | `/riot/account/v1/region/by-game/lol/by-puuid/{puuid}`                                                  | cluster                                                      |
| Invocador           | `/lol/summoner/v4/summoners/by-puuid/{puuid}`                                                           | plataforma (`br1`, `euw1`…)                                  |
| Elo                 | `/lol/league/v4/entries/by-puuid/{puuid}`                                                               | plataforma                                                   |
| Maestria            | `/lol/champion-mastery/v4/champion-masteries/by-puuid/{puuid}/top?count=N`                              | plataforma                                                   |
| Lista de partidas   | `/lol/match/v5/matches/by-puuid/{puuid}/ids?count=N` (`&type=ranked\|normal` ou `&queue=420\|440\|450`) | cluster `americas`, `asia`, `europe` ou `sea`                |
| Partida             | `/lol/match/v5/matches/{matchId}`                                                                       | cluster                                                      |

`ph2` e `th2` foram unidos ao `sg2` e não resolvem mais no DNS.

Imagens, nomes de campeões e itens vêm do [Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon), sem chave, com cache pela versão do jogo.

## Limites (por região)

| Chave                     | Limite                                           |
| ------------------------- | ------------------------------------------------ |
| Desenvolvimento e pessoal | 20 por segundo e 100 a cada 2 minutos            |
| Produção                  | 500 a cada 10 segundos e 30000 a cada 10 minutos |

Um card pede só o que as seções ligadas desenham. As partidas não são guardadas entre gerações: um card que olha 50 partidas faz cerca de 60 chamadas, então com chave pessoal cabem poucos cards por vez. Cada seção pede alguns ids a mais (`idsFor`), porque os remakes são descartados, e conta só a sua janela: ligar outra seção não muda o resultado.

O limite é da chave, não do card: o `Retry-After` de um 429 pausa aquele host para todos os cards do isolate. Cada card espera até 20 s no total; além disso falha na hora, sem chamar a Riot, e o card anterior do usuário fica.

Dados e imagens têm 50 s no total (o dashboard desiste aos 60 s), e a Riot sozinha, 45 s. As imagens recebem o que sobrar; a que não chega fica de fora do card.

## Regras da Riot seguidas aqui

- Partidas personalizadas nunca aparecem; remakes ficam fora de todas as contas.
- Nenhum MMR ou nota calculada.
- Nome e PUUID dos outros jogadores não saem da busca; o PUUID do usuário não entra nos dados do card nem nos erros.
- O logo da Riot não é usado como ícone.
- O aviso legal obrigatório está no rodapé do site e nos termos (`weeb-dashboard/lib/legal/riot-notice.ts`).

## Links oficiais

- [Portal do desenvolvedor](https://developer.riotgames.com/)
- [Políticas](https://developer.riotgames.com/policies/general)
- [Documentação do League of Legends](https://developer.riotgames.com/docs/lol)
- [Limites de uso](https://developer.riotgames.com/docs/portal#web-apis_rate-limiting)
