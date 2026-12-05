# Privacidade do RoadMath

Este inventário descreve o código atual e serve de referência para o [aviso público](../../src/app/privacidade/page.tsx). O desafio é gratuito e funciona sem cadastro. A conta e a sincronização dependem da configuração e da autorização de ativação. O endereço público de contato é `kuhora123@gmail.com`.

## Dados e finalidades

| Dados | Finalidade e local |
|---|---|
| Alternativa escolhida, resultado, resolução e estatísticas de estudo | O servidor recebe a escolha para corrigi-la. O navegador guarda o progresso do desafio e deriva o histórico e as estatísticas. O estudo sem conta depende apenas desse histórico local. |
| Lousa, rascunhos, cronômetro em andamento e tema | Ficam no navegador. O site usa as preferências para retomar o estudo e a aparência. Ao reconhecer um novo dia oficial, descarta estados de lousa e cronômetro anteriores. |
| Identidade, e-mail, perfil e sessão | Quando as contas estão habilitadas, o Google autentica o usuário e fornece dados de identidade ao Supabase Auth nos escopos `openid`, `email` e `profile`. O perfil pode incluir nome e foto. O RoadMath exibe o e-mail em Conta, usa o identificador do Auth para vincular o progresso e guarda apenas a sessão do Supabase nos cookies de sessão. [Identidade do Google](https://developers.google.com/identity/openid-connect/openid-connect) · [Login no Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) |
| Cookies de sessão, autorização e vínculo | Guardam a sessão do Auth e ajudam a manter o progresso na conta correta após expiração. São `HttpOnly`, `SameSite=Lax` e `Secure` em HTTPS. A confirmação da exclusão vale cinco minutos e está vinculada à sessão verificada. A marca de vínculo é configurada por até 400 dias e é removida na saída confirmada neste navegador. |
| Respostas sincronizadas e tempo de resolução | Se houver conta, o PostgreSQL guarda o identificador do titular, do desafio e do item, a data, a alternativa, o resultado, a dificuldade, o assunto quando disponível, a origem e o tempo quando registrado. A sincronização usa uma fila local por conta. Mediante confirmação, o histórico de visitante pode ser copiado para a conta. O servidor valida os acertos com o gabarito correspondente, preserva a origem importada e exclui os tempos importados das métricas de tempo. |
| Visualizações de página e dados de tráfego | O Vercel Web Analytics mede visualizações, origem das visitas, localização aproximada, navegador e tipo de dispositivo, sem cookies de analytics. A Vercel usa um hash diário da requisição para contar visitantes. O filtro aceita apenas páginas conhecidas, exclui callbacks e URLs com parâmetros de consulta, remove fragmentos e descarta referências externas com URL completa. A política `strict-origin` limita o cabeçalho de referência enviado pelo navegador à origem. O RoadMath não envia eventos personalizados, e-mails nem identificadores de contas ao Analytics. [Privacidade do Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy) |

A Vercel hospeda o site e executa sua aplicação. O Supabase fornece autenticação, banco PostgreSQL e armazenamento de figuras. O Google verifica a identidade no login opcional. Esses serviços podem gerar registros técnicos de requisições, erros e eventos de autenticação, conforme o serviço usado. [Vercel](https://vercel.com/legal/privacy-notice) · [Supabase](https://supabase.com/privacy) · [Google](https://policies.google.com/privacy?hl=pt-BR)

## Acesso, retenção e exclusão

- A leitura de progresso remoto exige sessão verificada e usa uma política de acesso por titular. O servidor limita os papéis de leitura e correção e marca as respostas privadas como `no-store`.
- O usuário pode limpar os dados locais do site pelo navegador. Essa ação pode apagar o histórico de visitante, preferências, rascunhos e pendências ainda não sincronizadas. Para progresso já sincronizado, use os controles da conta.
- O histórico de visitante e o tema permanecem no navegador até a limpeza dos dados locais. O progresso sincronizado permanece vinculado à conta. A limpeza de rascunhos e cronômetros em andamento de dias anteriores acontece quando o aplicativo reconhece a nova data oficial e consegue acessar o armazenamento.
- Na saída ou troca de conta, o aplicativo tenta enviar as pendências ou pede confirmação de descarte e limpa o escopo privado local. A expiração da sessão preserva rascunhos, cronômetros em andamento e fila nesse escopo para retomar na mesma conta, conforme a disponibilidade no navegador.
- Em **Conta**, a exclusão exige uma nova autorização com a mesma identidade Google e a confirmação da ação. A remoção no Auth apaga as respostas sincronizadas e importadas na base ativa e limpa os dados da conta no navegador usado. A conta do Google e o histórico de visitante permanecem. O tratamento de logs e eventuais cópias de segurança depende do serviço e da política aplicável.

## Informações operacionais a confirmar

- O proprietário precisa confirmar a identificação formal do controlador, como publicá-la, a base legal e a finalidade de cada tratamento, e como atender titulares, inclusive menores e seus responsáveis, pelo canal publicado. [Direitos dos titulares](https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados/direito-dos-titulares)
- Confirmar os papéis contratuais dos provedores, as regiões, os fluxos de dados e as regras aplicáveis a eventuais transferências internacionais.
- Conferir a retenção efetiva dos logs, as cópias de segurança e exportações do projeto, e como pedidos de exclusão serão tratados nesses sistemas. Registrar a política de retenção da correspondência recebida no canal de privacidade.
- Conferir o aviso com as configurações efetivas e validar o acesso, a sincronização e a exclusão antes da ativação pública de contas.
