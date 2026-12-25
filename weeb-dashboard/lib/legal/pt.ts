import type { LegalTexts } from "./types"

export const pt: LegalTexts = {
  terms: {
    title: "Termos de serviço",
    intro:
      "O WeebProfile é um projeto gratuito e de código aberto, mantido por uma pessoa, Lucas Diniz (LucasHenriqueDiniz no GitHub). Ao criar uma conta, você concorda com estes termos.",
    sections: [
      {
        heading: "O que o site faz",
        body: [
          "Você escolhe serviços como GitHub, MyAnimeList ou Steam, e o site cria cards em imagem para o seu README. Toda noite ele lê esses serviços de novo para manter os cards atualizados.",
        ],
      },
      {
        heading: "Sua conta e suas chaves",
        body: [
          [
            "Você precisa de uma conta para salvar cards. Cuide do seu acesso: o que for feito com ele é responsabilidade sua.",
            "Use só chaves e tokens que são seus, sem mais permissões do que o card precisa.",
            "Cada serviço tem as próprias regras, e elas continuam valendo para você quando um card lê seus dados lá.",
            "Você pode remover uma chave ou excluir a conta em Configurações, quando quiser.",
          ],
        ],
      },
      {
        heading: "O que não pode",
        body: [
          [
            "Publicar algo ilegal, algo que você não tem direito de usar ou algo que ataque ou exponha outra pessoa.",
            "Tentar sobrecarregar o site, burlar os limites ou entrar na conta de outra pessoa.",
          ],
          "Um card, template ou conta que faça isso pode ser removido.",
        ],
      },
      {
        heading: "Os cards são públicos",
        body: [
          "Quem tiver o endereço de um card vê a imagem, com ou sem conta. Deixe de fora o que você não colocaria num README público.",
        ],
      },
      {
        heading: "Sem garantias",
        body: [
          "O site é gratuito e oferecido como está. Ele pode sair do ar, mudar ou acabar. Os serviços que ele lê também podem falhar, mudar as regras ou passar a cobrar, e aí o card para de atualizar.",
          "Até onde a lei permite, ninguém responde por prejuízos causados pelo uso do site.",
        ],
      },
      {
        heading: "Código e marcas",
        body: [
          "O código é aberto, sob a licença Apache 2.0. Os nomes, logos e imagens dos serviços são dos donos deles, e o WeebProfile não tem ligação com nenhum.",
        ],
      },
      {
        heading: "Mudanças nestes termos",
        body: ["Quando os termos mudam, a data no topo desta página muda junto."],
      },
    ],
  },
  privacy: {
    title: "Política de privacidade",
    intro:
      "O que o site guarda sobre você, para quê, quem mais recebe e como apagar. O responsável por esses dados é Lucas Diniz, que mantém o WeebProfile.",
    sections: [
      {
        heading: "O que é guardado",
        body: [
          [
            "Conta: seu e-mail e os dados de acesso. Se você entra com o GitHub ou o Google, também o que esse serviço envia, como está explicado abaixo.",
            "Nomes de usuário, IDs, chaves e tokens dos serviços que você conecta. As chaves e os tokens ficam cifrados, e o site nunca mostra de novo.",
            "Seus cards: opções, textos, links, as imagens que você envia, as datas e o último erro.",
            "Os templates que você salva e os que você curte.",
            "Se a sua conta é de antes da troca do acesso, em dezembro de 2026: o número que ela tinha e o dia em que passou para o novo. Seu acesso antigo também continua na Clerk. Os dois são apagados quando você exclui a conta.",
            "A hora em que você gerou um card manualmente pela última vez, para limitar a frequência.",
            "Erros do servidor: o endereço que foi pedido e a mensagem de erro. Apagados depois de 30 dias.",
            "Um registro técnico de cada card gerado: um código calculado a partir da sua conta, os sites fotografados e as mensagens de erro dos serviços, que podem citar seu nome de usuário. Apagado depois de 7 dias.",
            "Se você testa uma prévia na página inicial: um código calculado a partir do seu endereço IP, para limitar o uso. Apagado em até dois dias.",
          ],
          "Tudo isso serve para criar seus cards, manter o site funcionando e evitar abuso. O site não tem anúncios, não põe no seu navegador nenhuma ferramenta de medição ou rastreamento e não vende dados.",
        ],
      },
      {
        heading: "Entrar com o Google ou o GitHub",
        body: [
          [
            "O Google envia só seu nome, seu e-mail e sua foto. O site não pede mais nada, e não consegue ver seu Gmail, seus contatos, seus arquivos nem o resto da sua conta do Google.",
            "O GitHub envia seu perfil e seus endereços de e-mail. Com isso, o site não consegue ver repositórios privados nem mudar nada no GitHub.",
          ],
          "Esses dados servem para reconhecer sua conta e mostrar a você seu nome e sua foto no painel. Quem os guarda é a Clerk, o serviço de acesso. Eles não são usados para anúncios nem repassados a mais ninguém.",
        ],
      },
      {
        heading: "O que outras pessoas podem ver",
        body: [
          [
            "A imagem de cada card, para quem tiver o endereço, com os dados que você escolheu mostrar nela.",
            "Os templates que você torna públicos: o nome, a descrição, as seções, o visual e uma imagem do card de origem. Seu nome de usuário e seus textos não vão nas opções que os outros copiam, mas aparecem se estiverem nessa imagem.",
          ],
        ],
      },
      {
        heading: "Quem mais recebe dados",
        body: [
          [
            "Clerk, que cuida das contas e do acesso. Ela também registra cada entrada, com o navegador e o endereço IP.",
            "Cloudflare, que hospeda o site, o banco de dados e as imagens. Como qualquer hospedagem, ela vê o endereço IP de quem visita. Também confere, no cadastro, que você não é um robô.",
            "Os serviços dos seus cards, como GitHub ou Steam: o site envia a eles seu nome de usuário e, quando precisam, sua chave. Uma prévia na página inicial envia o nome de usuário digitado nela.",
            "GitHub, quando você abre a página de um card: seu navegador pergunta a ele sobre o README do seu perfil, então o GitHub vê seu nome de usuário e seu endereço IP.",
            "Os sites que você coloca num card: o servidor visita cada um para pegar uma imagem.",
            "Os sites que hospedam as imagens de exemplo do editor, como Last.fm, MyAnimeList e GitHub: seu navegador baixa essas imagens, então esses sites veem seu endereço IP.",
            "Google, que fornece o ícone de cada site que você coloca num card, então recebe o domínio desse site.",
          ],
          "Essas empresas podem tratar os dados fora do seu país.",
        ],
      },
      {
        heading: "O que fica no seu navegador",
        body: [
          "Os cookies da Clerk, que mantêm você conectado. O armazenamento do navegador também guarda o idioma, o tema, como você deixou os painéis, sua lista de cards, o card que está editando, com o que ainda não salvou, e as descrições de imagem e o nome de usuário do GitHub que você digitou para copiar um card. Excluir a conta apaga o que é sobre você.",
        ],
      },
      {
        heading: "Por quanto tempo, e como apagar",
        body: [
          [
            "Seus dados ficam guardados enquanto a conta existir, mesmo que você pare de usar.",
            "Excluir um card apaga as imagens dele. Remover uma chave, em Configurações, apaga a chave.",
            "Excluir a conta, em Configurações, apaga seus cards, imagens, templates, chaves e o acesso. Não dá para desfazer.",
            "A Cloudflare mantém pontos de restauração do banco por até 30 dias, então um dado apagado ainda pode estar em um deles até lá.",
            "As capturas de tela de sites usados em cards são guardadas pelo endereço do site, sem nada que ligue a você, e não são apagadas com a conta.",
            "O GitHub e outros sites podem manter uma cópia de uma imagem que já mostraram.",
          ],
        ],
      },
      {
        heading: "Seus direitos",
        body: [
          "Você pode ver, corrigir e apagar seus dados no próprio site. Para qualquer outra coisa, use o contato abaixo.",
        ],
      },
    ],
  },
}
