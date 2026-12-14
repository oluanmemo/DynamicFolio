# Produção Comercial & Short-form

A seção entra entre Cases e SelectedEdits em /editing e /en/editing. Ela só aparece quando há itens na seleção. As rotas continuam estáticas, com os metadados existentes. A implementação usa App Router do Next.js 16, React 19, CSS Modules, Lucide, LanguageContext, ScrollObserver e os estilos de SelectedEdits. O carrossel de imagens de Projects troca slides individuais. Os players anteriores são de YouTube e arquivos locais. A galeria precisa de rolagem contínua e de um único player do TikTok em um diálogo nativo.

## Coleta

1. Abra scripts/reposts.html localmente no computador. Em outra aba, abra [@luanshd7](https://www.tiktok.com/@luanshd7) e escolha **Republicados**.
2. Se o navegador permitir, selecione um grupo de cards com o mouse, copie e cole na ferramenta. Role manualmente a aba para carregar mais e repita. A ferramenta lê links presentes no HTML ou texto colado, sem acessar sua sessão nem fazer requisições. Não cole dados pessoais. Confira se a seleção não incluiu sugestões ou a grade de publicações próprias.
3. Desmarque itens indesejados e exporte o JSON. Se os cards não tiverem links copiáveis, use um TXT com URLs completas das publicações originais, uma por linha. Links encurtados precisam ser abertos no navegador para obter a URL final. Guarde o arquivo de entrada fora do repositório público.

## Importação local

Use Node 22.18+ ou 24 e execute na raiz do projeto. No primeiro uso, instale o projeto com npm ci.

```sh
npm run commercial -- import ~/Downloads/reposts.json
```

O importador aceita JSON com uma lista de URLs ou texto. Só aceita links HTTPS do TikTok no formato /@perfil/video/ID. O autor é o perfil indicado pelo link e deve ser conferido. A importação remove parâmetros, preserva o ID como texto e mantém o primeiro registro de cada ID. Confira .commercial/rejected.json quando houver rejeições parciais. Uma entrada inteiramente inválida interrompe o processo.

Os dados ficam em **.commercial/catalog.json**, fora do Git. Faça backup privado dessa pasta antes de trocar de computador. Não execute duas importações simultaneamente. A gravação usa substituição atômica. As consultas oEmbed são sequenciais, com intervalo de um segundo e timeout de oito segundos. Bloqueio, limite ou erro de rede interrompe as consultas e preserva links pendentes. Use a opção --offline após o caminho para pular o enriquecimento. Execute o comando abaixo para consultar os itens ainda sem resposta válida quando o acesso estiver disponível.

```sh
npm run commercial -- retry
```

## Prévia e curadoria

Para ver itens pendentes em desenvolvimento, depois da importação, execute

```sh
COMMERCIAL_PREVIEW=1 npm run dev -- -H 127.0.0.1
```

Visite http://127.0.0.1:3000/editing#comercial e recarregue após alterar o arquivo. Não compartilhe essa prévia. A flag é ignorada no build de produção.

Edite os registros em .commercial/catalog.json. Não altere id, author, provider ou url. Reimportar o mesmo ID preserva o registro inteiro. Confira a participação de Luan, a conta de origem e as permissões da SHD e das marcas individualmente.

| Campo | Como usar |
| --- | --- |
| curation | pending para revisar, approved para selecionar, hidden para retirar sem apagar |
| permission | pending até confirmar, granted quando autorizado, denied quando recusado |
| brand, title | Marca ou projeto e título. Marcas preenchidas aparecem no filtro |
| role | capture para captação, capture_editing para captação e edição, editing para edição, full para produção completa ou vazio |
| featured | true para incluir em Melhores trabalhos e priorizar na ordem |
| order | Número crescente dentro da prioridade, null para usar a data de importação |
| cover | Caminho opcional /commercial/nome.webp em public/commercial, apenas com autorização. Também aceita jpg, jpeg, avif e png |
| thumbnail | Referência temporária do oEmbed, somente no arquivo local. A página usa uma capa estável ou cartaz numerado |
| importedAt, checkedAt | Datas de descoberta e de consulta concluída |

Gere a seleção pública após cada alteração de curadoria, inclusive se houver revogação de permissão.

```sh
npm run commercial -- select
npm run test:commercial
npm run lint
npx tsc --noEmit
npm run build
```

Apenas approved **e** granted entram em catalog/commercial.json. Revise o diff e as capas autorizadas. O comando não publica o site. A atualização vai ao ar no próximo deploy autorizado pelo fluxo habitual. Se o arquivo privado estiver incompleto, restaure o backup. Para retirar um item, use hidden e regenere a seleção. Remova também eventuais capas públicas que perderam autorização.

## Capas

As 24 capas autorizadas da seleção SHD foram obtidas nas publicações individuais e salvas como imagens WebP em `public/commercial/<id>.webp`. A URL de origem no CDN do TikTok expira. Evite usar essa URL diretamente como capa. Os arquivos de vídeo continuam exclusivamente no TikTok.

Para incluir novas capas em lote, salve as imagens autorizadas com o ID de cada vídeo como nome de arquivo nessa pasta. Use proporção 3:4, preferencialmente 480 × 640. Ao executar `npm run commercial -- select`, o seletor associa os arquivos WebP presentes aos registros aprovados e autorizados sem capa manual. Revise as imagens antes de enviá-las ao Git, pois tudo em public é acessível diretamente. Remova arquivos de itens desativados se a autorização tiver sido revogada.

## Funcionamento e limites

- A [Display API](https://developers.tiktok.com/doc/tiktok-api-v2-video-list) lista publicações. A [consulta de reposts](https://developers.tiktok.com/doc/research-api-specs-query-user-reposted-videos) exige o escopo research.data.basic e acesso aprovado. O [histórico de compartilhamentos](https://developers.tiktok.com/doc/data-portability-data-types) não identifica de forma inequívoca a aba Republicados. Nenhuma sincronização foi agendada.
- Neste ambiente, o navegador recebeu HTTP 403 no perfil. Não foi possível verificar o conteúdo da aba nem se copiar os cards dessa página preserva as URLs. A ferramenta foi testada com seleção HTML e texto controlados. O [oEmbed](https://developers.tiktok.com/doc/embed-videos) respondeu para o exemplo oficial, sem título ou capa. Esses dados são opcionais.
- O [player oficial](https://developers.tiktok.com/doc/embed-player) só é montado ao abrir um card. Pode haver limites por domínio, bloqueios regionais ou remoção da publicação. O link original continua disponível. Não há cópia de vídeo ou coleta de credenciais.
- Duas fileiras a partir de dois itens. Em acervos pequenos os cards se repetem visualmente no desktop para preencher o loop. Com um item há apenas um card. Ajuste rows em CommercialGallery.tsx para três fileiras. O acervo usa provider e id. Para outra fonte, adicione a normalização e o player desse provedor.
- Validação local em Chromium com exemplos da documentação fora do catálogo público e player simulado. Desktop 1440 × 1000, toque 390 × 844, movimento reduzido, pausa, loop, navegação por teclado, Escape, foco, seleção de IDs e erro do player. A reprodução real dos trabalhos depende de URLs verificadas.
