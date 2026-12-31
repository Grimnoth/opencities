# Como contribuir

[English](../../CONTRIBUTING.md) | [简体中文](zh.md) | [Español](es.md) | [Français](fr.md) | [日本語](ja.md) | [Deutsch](de.md) | Português (Brasil) | [Italiano](it.md) | [한국어](ko.md) | [हिन्दी](hi.md) | [Polski](pl.md) | [Русский](ru.md) | [עברית](he.md) | [Suomi](fi.md) | [العربية](ar.md) | [Bahasa Indonesia](id.md) | [Türkçe](tr.md) | [Tiếng Việt](vi.md) | [नेपाली](ne.md) | [ไทย](th.md)

O jeito mais fácil é deixar sua IA preparar tudo. Copie um prompt de [opencities.dev](https://opencities.dev) ou peça ao seu agente de programação para ler [AGENTS.md](../../AGENTS.md). Esse arquivo está em inglês, mas seu agente pode conversar com você em português.

## Nossos seis princípios

1. **Abertura.** Não adicione nada ilegal nem privado. Adicione só o que todos podem usar: seu próprio trabalho ou fontes com licença aberta, com os créditos. Nunca copie do Google, da Apple ou de outros mapas fechados. Se tiver dúvida sobre os direitos, deixe de fora.
   - **[Nunca mostre um país](../../AGENTS.md#name-places-without-a-country)** no site: nem nome, código, bandeira ou fronteira, só a cidade e seu estado ou província, ou [a cidade da qual o lugar faz parte](../../AGENTS.md#is-it-part-of-a-city).
2. **Funciona e não quebra nada.** Todas as verificações passam, o tour funciona e os outros lugares continuam como estão.
3. **Velocidade.** Cada lugar fica dentro dos nossos [limites de velocidade](../../README.md#keep-every-place-fast), também no celular. Não precisa ser o mais rápido possível.
4. **Fiel ao lugar real.** Não mostre nada claramente falso nem engane ninguém de propósito. Erros pequenos não são problema, porque podem ser corrigidos depois.
5. **Simplicidade.** A mudança não sobrecarrega a tela.
6. **Encanto.** Com os cinco primeiros atendidos, ofereça tanto encanto quanto as fontes disponíveis permitirem: para quem desenvolve e para quem joga e só quer curtir o lugar, principalmente ao explorá-lo com um avatar.

## O que acontece com o seu pull request

1. **Verificações automáticas** conferem o formato, a posição, o tamanho e as fontes.
2. **Uma pessoa** olha o resultado em 3D. Pequenas mudanças em um só lugar, como um edifício, são aceitas automaticamente depois das verificações.
3. Depois de aceito, ele aparece no opencities.dev, e seu nome de usuário do GitHub entra na página de colaboradores.

**Abra quantos pull requests de cidades e edifícios quiser.** Do aplicativo inteiro, revisamos no máximo 2 por pessoa por dia, e o restante espera até o dia seguinte. É do aplicativo inteiro o que muda o visualizador, o site ou outro código usado por todas as cidades, mesmo que venha com uma cidade.

**Se a mudança for do aplicativo inteiro, diga em uma linha qual dos nossos cinco indicadores ela melhora:** novos colaboradores, colaboradores satisfeitos que voltam, novos desenvolvedores, desenvolvedores satisfeitos que continuam, ou velocidade, estabilidade e escalabilidade, também com grandes migrações. Se não for nenhum, diga que é outra manutenção. Isso só decide o que revisamos primeiro. Cidades, edifícios e a aparência do mapa não precisam disso.

## Boas primeiras contribuições

- Clique em um edifício que você conhece no site e escolha “Melhorar este edifício”.
- Adicione sua cidade. Todo lugar novo segue [as mesmas regras](../../AGENTS.md#the-rules-for-every-new-place).
- Crie um edifício famoso com [todos os detalhes que quiser](../../AGENTS.md#add-a-building-or-improve-one). De perto, todos aparecem; de longe, aparece uma versão simples.
- Corrija uma altura ou um telhado que pareça errado.
- Corrija uma tradução, ou adicione um idioma, em [`site/src/i18n`](../../site/src/i18n).

Você não precisa escrever fatos nem história. [O Exa os encontra na hora](../../AGENTS.md#what-a-buildings-page-says) quando alguém abre um edifício, no idioma dessa pessoa.

## Cuidar de uma cidade

Se você conhece bem uma cidade, pode se tornar responsável por ela e revisar as mudanças. Abra uma issue para pedir.

## Seu trabalho e as licenças

Ao contribuir, você concorda que seu código seja compartilhado sob a [licença MIT](../../LICENSE) e seus dados de cidades sob a [ODbL](../../DATA-LICENSE.md). Adicione apenas o que você tem o direito de compartilhar.

Seja gentil e presuma boas intenções.
