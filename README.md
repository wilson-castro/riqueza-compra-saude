# Riqueza compra saúde?

Este repositório tem o site, os dados, o processamento, a análise, o documento final e os slides do
projeto "Riqueza compra saúde?". O site usa gráficos interativos para mostrar como mudaram a renda,
a saúde, os serviços básicos, a demografia e as diferenças entre mulheres e homens em 217 países,
de 1990 a 2024. Os dados são os World Development Indicators (WDI), do Banco Mundial.

O site está publicado em https://wilson-castro.github.io/riqueza-compra-saude/.

Projeto final de Visualização de Dados do Mestrado e Doutorado em Ciência da Computação (MDCC) da
UFC, feito por Wilson Costa de Castro em 2026.

## Documentos

- [Documento final em PDF](docs/Documento-Final_Wilson_Costa_de_Castro.pdf) e
  [em Word](docs/Documento-Final_Wilson_Costa_de_Castro.docx). Ele descreve o tema, os dados, as
  perguntas, as hipóteses, como a visualização responde a cada uma, as dificuldades, as lições e o
  uso de inteligência artificial.
- [Slides da apresentação em PDF](docs/Apresentacao-Final_Wilson_Costa_de_Castro.pdf) e
  [em PowerPoint](docs/Apresentacao-Final_Wilson_Costa_de_Castro.pptx).

## O tema

O trabalho investiga se o aumento da renda de um país basta para que sua população viva mais e
melhor. Viver mais é medido pela expectativa de vida ao nascer. Viver melhor inclui saúde, acesso a
serviços básicos, estrutura demográfica e produtiva e diferenças entre mulheres e homens.

O estudo é exploratório e observacional e usa médias por país. Por isso, ele mostra associações, e
não causa e efeito, e os resultados valem para países, e não para pessoas.

## Perguntas, hipóteses e respostas

As perguntas 2, 3 e 4 têm hipóteses, escritas depois de uma primeira exploração dos dados. As
perguntas 1, 5 e 6 são descritivas. A pergunta 7 surgiu durante a análise. O documento final traz
os números e as ressalvas de cada resposta.

1. Como mudaram os indicadores de 1990 a 2024, e como mudou a distância entre regiões e grupos de
   renda? A expectativa de vida no mundo foi de 65,1 para 73,5 anos. A distância entre a região com
   a maior e a com a menor expectativa de vida caiu de 25,4 para 16,4 anos. O site responde nos três
   primeiros passos da história e nas linhas do painel.
2. Quão forte é a associação entre a renda e a saúde? A hipótese 1 diz que a renda está associada a
   boa parte da variação da saúde entre os países, mas não a toda, e ela se sustenta. A correlação
   entre o logaritmo do PIB per capita e a expectativa de vida é de 0,86 em 2023, e 27 países ficam
   a mais de 5 anos do esperado para a sua renda. O site responde com a linha de tendência e a cor
   pela distância até ela, nas bolhas, e com a matriz de correlação do painel.
3. Com o aumento da renda, os países passam pela mesma sequência de mudanças? A hipótese 2 se
   sustenta quanto à direção. Dos 166 países em que a renda cresceu, a fecundidade caiu em 163 e a
   população idosa subiu em 148. O tamanho da mudança, porém, não acompanha o ritmo da renda. O site
   responde nos passos de fecundidade e de população idosa e nas coordenadas paralelas.
4. Os indicadores sobre a situação das mulheres melhoram com a renda? A hipótese 3 se sustenta só em
   parte. A fecundidade adolescente cai com a renda (r = −0,76). A participação feminina no trabalho
   tem forma de U, e a diferença de expectativa de vida entre os sexos não acompanha a renda. O site
   responde nos dois últimos passos da história e nas coordenadas paralelas.
5. Quanto a expectativa de vida caiu na COVID-19, e quanto tempo levou a recuperação? Ela caiu em 182
   dos 217 países entre 2019 e 2021, e em 2023 186 países já tinham voltado ao valor de 2019. O site
   responde no gráfico da COVID-19.
6. Onde o Brasil está, comparado ao seu grupo de renda e à sua região? O Brasil vive 1,4 ano a mais
   do que a sua renda prevê. A fecundidade adolescente, de 42,7 por mil, fica acima da mediana dos
   países de renda média-alta e perto da mediana da América Latina e Caribe. O site responde no
   gráfico do Brasil.
7. Dentro de cada país, o crescimento da renda acompanha o ganho em anos de vida? Quase não. A
   correlação entre o crescimento do PIB per capita e os anos de vida ganhos de 1990 a 2023 é de
   0,12, e a expectativa de vida subiu em 99% dos países. O site mostra a nuvem inteira de bolhas
   subindo e cita esse número no segundo passo da história.

## O site

A página tem três partes.

- Uma história guiada em nove passos, em que um gráfico de bolhas muda conforme o texto rola.
- Dois gráficos fixos, um da expectativa de vida na COVID-19 e outro que compara o Brasil com o seu
  grupo de renda ou a sua região.
- Um painel livre com seis visões ligadas e uma tabela com os dados. A tabela tem busca por país,
  filtros de região e de grupo de renda, ordenação por coluna e páginas.

As visões básicas do painel são as bolhas, as linhas no tempo e o ranking em barras. As especiais
são a matriz de correlação, as coordenadas paralelas e o mapa coroplético, que pinta cada país pelo
valor do indicador. As visões são coordenadas. Arrastar sobre um eixo das coordenadas paralelas
filtra os países também nas bolhas, no mapa e no ranking. Clicar numa célula da matriz leva aquele
par de indicadores para os eixos das bolhas. Clicar num país passa a acompanhá-lo em todas as
visões.

O site também tem tema claro e escuro, um tutorial do painel e layout para celular.

## Os dados

O arquivo completo do WDI (`WDI_CSV.zip`, 283 MB compactado, versão de 08/10/2026) tem 1.498
indicadores para 217 países e 49 agregados, de 1960 a 2025. O projeto usa 14 indicadores, 217
países e 35 anos, de 1990 a 2024. Um indicador entrou quando ajudava a responder uma pergunta, tinha
dado para pelo menos 180 países em 2023, não repetia outro indicador e podia ser explicado em uma
frase. Dois indicadores se repetem quando medem quase a mesma coisa e têm correlação de 0,9 ou mais.

Os contornos do mapa vêm do Natural Earth, um conjunto de mapas de domínio público. Os valores
ausentes ficam como lacuna e não são estimados. Em 2023, 20 países não têm dado de PIB, quase todos
em guerra, sob sanções ou com estatísticas fechadas, então as contas com a renda usam 197 países.

## Tecnologias

- D3.js 7, a biblioteca de JavaScript que desenha os gráficos em SVG, numa cópia em `vendor/`.
- HTML, CSS e JavaScript, sem servidor de aplicação. O visual segue o Material Design 3, com a fonte
  Roboto.
- Python e Jupyter para preparar os dados. O notebook também roda no Google Colab.
- GitHub Pages para publicar.

## Como ver no computador

O site é estático, mas o navegador não deixa uma página aberta direto do arquivo ler outros
arquivos. Por isso é preciso um servidor local. Rode este comando na raiz do repositório e abra
http://localhost:8000 no navegador.

```bash
python3 -m http.server 8000
```

## Como refazer os dados

O notebook baixa o WDI e o Natural Earth direto da fonte e refaz os arquivos de `dados/`. Abra o
[notebook no Google Colab](https://colab.research.google.com/github/wilson-castro/riqueza-compra-saude/blob/main/processamento/processamento.ipynb)
ou rode este comando na raiz do repositório, com Jupyter e matplotlib instalados.

```bash
jupyter notebook processamento/processamento.ipynb
```

## Como refazer as contas da análise

Dois scripts em Python, só com a biblioteca padrão, refazem os números do documento final e dos
slides. O primeiro lê os mesmos arquivos do site.

```bash
python3 -I analise/verificar_hipoteses.py
```

O segundo calcula as correlações usadas na escolha dos indicadores. Ele precisa da pasta extraída
do arquivo completo do WDI, que fica em https://databank.worldbank.org/data/download/WDI_CSV.zip.

```bash
python3 -I analise/verificar_correlacoes_selecao.py <pasta_extraida>
```

## Como publicar

O GitHub Pages hospeda o site de graça a partir deste repositório e serve o ramo `main` a partir da
raiz. Cada envio para o `main` atualiza o site em um ou dois minutos.

## Uso de inteligência artificial

Este trabalho segue a Política de Integridade na Atividade Científica do CNPq (Portaria CNPq nº
2.664, de 6 de março de 2026). Os assistentes de inteligência artificial generativa Claude Code, da
Anthropic, e Codex, da OpenAI, foram usados em três atividades. Eles revisaram a redação dos textos,
escreveram e corrigiram partes do código do site a partir de pedidos do autor e ajudaram a escrever
os scripts de exploração dos dados. O autor definiu as perguntas, as hipóteses e o desenho das
visualizações, revisou o que os assistentes produziram e responde por todo o conteúdo. O documento
final detalha esse uso.

## Estrutura do repositório

- `index.html` tem o texto da história e a estrutura da página.
- `estilo.css` tem cores, tipos e o layout, incluindo o de celular e o tema escuro.
- `js/historia.js` define o que o gráfico mostra em cada passo da história (a lista `PASSOS`), além
  dos gráficos da COVID-19 e do Brasil.
- `js/bolhas.js` é o gráfico de bolhas usado na história e no painel.
- `js/explorar.js` é o painel livre, com bolhas, matriz de correlação, linhas, coordenadas
  paralelas, mapa, ranking e tabela, e as ligações entre eles.
- `js/meupais.js` e `js/mapaMeuPais.js` cuidam do país que o leitor escolhe no alto da página. Ele
  fica destacado em todos os gráficos, e a escolha fica salva no navegador.
- `js/destaque.js` é a busca de países, usada em vários gráficos.
- `js/tocador.js` é o controle de tempo de cada gráfico do painel. Cada gráfico tem o seu ano.
- `js/tutorial.js` guia o leitor pelos controles e visões do painel.
- `js/ferramentas.js` mostra o botão flutuante que abre os controles do painel.
- `js/tema.js` guarda a escolha do tema claro, escuro ou do sistema.
- `js/base.js` lê os dados e guarda cores, formatos e contas comuns, como a correlação de Pearson.
- `dados/` tem os CSV que a página lê e o contorno dos países (`mundo.json`).
- `processamento/` tem o notebook que refaz os dados e as tabelas auxiliares que ele usa.
- `analise/` tem os scripts que refazem as contas da análise.
- `docs/` tem o documento final e os slides.
- `vendor/d3.min.js` é uma cópia local do D3 7.9.0, para o site não depender de outro servidor.
- `.nojekyll` avisa o GitHub Pages para servir os arquivos como estão, sem passar pelo Jekyll, o
  gerador de sites que ele usa por padrão.

## Fontes

- World Bank. World Development Indicators. https://data360.worldbank.org/en/dataset/WB_WDI
- Natural Earth. Free vector and raster map data. https://www.naturalearthdata.com/
- M. Bostock. D3.js. https://d3js.org
- Gapminder Tools, que inspirou o gráfico de bolhas. https://www.gapminder.org/tools/
- M. Bostock. The Wealth & Health of Nations. https://bost.ocks.org/mike/nations/
