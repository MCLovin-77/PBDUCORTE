# PBDUCORTE Barbearia — protótipo interativo

Protótipo de site responsivo para uma barbearia de atendimento individual. Foi feito com HTML, CSS e JavaScript puro, sem dependências de build.

## Como executar

Sirva a pasta do projeto por HTTP e abra `index.html` em um navegador moderno. Por usar módulos JavaScript nativos, abrir o arquivo diretamente com `file://` pode ser bloqueado pelo navegador. No VS Code, use a extensão Live Server ou outro servidor estático local.

## Organização

- `index.html`: estrutura da página pública, formulário de agendamento e painel do proprietário.
- `css/styles.css`: identidade visual, componentes e regras responsivas.
- `js/main.js`: ponto de entrada; inicializa as funcionalidades da página.
- `js/state.js`: estado compartilhado, carregado inicialmente do armazenamento local.
- `js/core/config.js`: catálogo de serviços, expediente, chaves de armazenamento e configuração de senha.
- `js/core/storage.js`: leitura e gravação JSON no `localStorage`, com registro de erros.
- `js/core/utils.js`: utilitários de DOM, formatação, escape de HTML, datas e notificações.
- `js/features/booking.js`: renderização dos serviços, disponibilidade e criação de agendamentos.
- `js/features/gallery.js`: renderização da galeria pública.
- `js/features/mobile-menu.js`: comportamento do menu de navegação em telas estreitas.
- `js/features/admin/index.js`: autenticação demonstrativa, formulários, ações da agenda, galeria, estoque e caixa.
- `js/features/admin/views.js`: modelos HTML das abas do painel (resumo, agenda, galeria, estoque, caixa e relatórios).
- `assets/logo.png`: logo fornecida para a barbearia.

Os arquivos JavaScript usam módulos ES nativos (`import`/`export`); não há processo de build nem dependências externas. As funções exportadas e os módulos incluem documentação JSDoc.

## Mapa do código

### Inicialização e dependências

`index.html` carrega `js/main.js` como módulo. O ponto de entrada renderiza os serviços e a galeria, registra os eventos de agendamento e do painel, ativa o menu móvel e atualiza o ano do rodapé. Os módulos de funcionalidades importam somente a configuração, o estado e os utilitários necessários; `state.js` centraliza os dados em memória.

### Funcionalidades

- **Agendamento (`features/booking.js`)**: `renderServices()` preenche catálogo e seletor de serviço; `getAvailability()` calcula inícios de atendimento disponíveis de 30 em 30 minutos, considerando expediente, serviços já marcados e horários passados no dia atual. `initBookingForm()` valida e persiste uma reserva. `upcomingAppointments()` e `appointmentTime()` apoiam as visualizações administrativas. Depois de mudanças na agenda, `refreshBookingAvailability()` atualiza o seletor público.
- **Galeria (`features/gallery.js`)**: `renderGallery()` exibe fotos e legendas guardadas localmente ou uma mensagem vazia.
- **Painel (`features/admin/index.js`)**: configura ou verifica a senha, controla acesso/abas, atende eventos dos formulários e executa ações de remarcação, conclusão, cancelamento e gestão de fotos, estoque e movimentações. A senha pode ser alterada na aba Segurança; o formulário valida a senha atual e exige no mínimo 10 caracteres. A senha é transformada no navegador usando PBKDF2-SHA-256, sal aleatório e a quantidade de iterações de `core/config.js`; isto é demonstrativo e não constitui autenticação segura de produção.
- **Telas do painel (`features/admin/views.js`)**: monta o conteúdo HTML das abas e calcula indicadores a partir do estado atual.
- **Utilitários (`core/utils.js`)**: `escapeHtml()` deve ser usado para texto dinâmico inserido em HTML; os formatadores atendem moeda, datas e horários; `showToast()` apresenta notificações temporárias.
- **Persistência (`core/storage.js`)**: serializa objetos com JSON. Falhas de leitura são registradas no console e usam o valor padrão; falhas de gravação também mostram aviso ao usuário.

### Dados locais

O estado da aplicação corresponde às chaves `pducorte.*` definidas em `core/config.js`:

- `appointments`: `{ id, name, phone, serviceId, date, start, status, createdAt }`. `date` usa `AAAA-MM-DD`; `start` representa minutos após meia-noite; `status` é `scheduled`, `completed` ou `cancelled`.
- `gallery`: `{ id, image, caption }`. `image` é uma imagem codificada como Data URL.
- `stock`: `{ id, name, quantity, price }`.
- `transactions`: `{ id, date, type, description, amount, method }`. `type` é `income` ou `expense`; `date` usa `AAAA-MM-DD`.
- `ownerCredentials`: `{ salt, hash, iterations }`, criado no primeiro acesso.

Para acrescentar comportamento, mantenha a lógica da interface no módulo da funcionalidade correspondente, o catálogo/configurações em `core/config.js` e os dados compartilhados em `state.js`. Quando mudar o formato persistido ou os fluxos públicos, atualize também este mapa e os limites abaixo.

## Funcionalidades demonstradas

- Serviços e preços: Nevou (R$ 180), Luzes (R$ 120), Cabelo (R$ 30), Barba (R$ 25), Cavanhaque (R$ 20) e Sobrancelha (R$ 10).
- Duração por serviço e horários de início em intervalos de 30 minutos.
- Agenda: segunda, quarta e sábado, das 13h30 às 18h; quinta e sexta, das 13h30 às 22h; terça e domingo fechados.
- Escolha explícita do dia da semana antes de selecionar uma das próximas datas disponíveis desse dia.
- Reserva sem conta, com nome e telefone; horários ocupados deixam de aparecer.
- Painel do proprietário com criação de senha no primeiro acesso e pedido de senha nas aberturas seguintes; agenda, remarcação/cancelamento, registro de conclusão e pagamento, galeria, estoque, caixa e resumo de relatórios.
- Galeria com cadastro local de fotos e legenda.
- Atalho para WhatsApp na confirmação e na agenda, com texto de contato/lembrete preparado.
- Pagamento presencial após o serviço: Pix, débito ou dinheiro.

## Limites importantes do protótipo

Este é um protótipo de front-end, não um sistema de produção. Os agendamentos, produtos, movimentações, fotos e credenciais ficam no `localStorage` do navegador em que o site foi aberto; não são sincronizados entre dispositivos nem têm cópia de segurança. A senha é definida no primeiro acesso e seu verificador é derivado no navegador com PBKDF2; isso demonstra o fluxo de autenticação, mas não protege os dados contra alguém com acesso aos arquivos, ao navegador ou ao armazenamento local. Para dados reais, a autenticação e autorização devem acontecer no servidor. O WhatsApp é aberto como link e exige ação do usuário: não há envio automático de lembretes. Os valores de caixa e relatórios são demonstrativos e dependem dos registros feitos pelo proprietário.

Para uso real, será necessário implementar servidor e banco de dados, autenticação e permissões, armazenamento de imagens, sincronização/reserva atômica de horários e uma integração apropriada para mensagens.
