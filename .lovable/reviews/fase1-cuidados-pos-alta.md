# Revisão da Fase 1 — Cuidados pós-alta

## Resultado

A Fase 1 está concluída e a Fase 2 permanece pausada. O ProAlta agora usa linguagem de alta hospitalar geral, mantendo os conteúdos e módulos de nutrição enteral e das demais terapias.

Nenhum paciente, convite, credencial ou dado clínico de teste foi criado nesta revisão.

## Esquema criado

| Tabela | Finalidade e campos principais |
|---|---|
| `care_plans` | Um plano ativo por paciente, hospital, data da alta, situação e observações. |
| `care_items` | Medicamentos, curativos, retornos, exames e outros cuidados; registra dose/via, local/material, instruções, sinais de alerta, período ou uso contínuo e módulo opcional. |
| `care_item_schedules` | Horário fixo ou intervalo em horas, dias da semana e fuso; padrão `America/Sao_Paulo`. |
| `care_item_logs` | Horário previsto e real, situação (`feito`, `pulado`, `atrasado`) e observação. |
| `care_team` | Vínculo de familiares/cuidadores ao paciente, parentesco e autor do convite. |
| `care_plan_templates` | Modelos de plano por hospital e tipo de alta. |
| `care_plan_template_items` | Itens, ordem e prazos padrão de cada modelo. |
| `patient_checkins` | Acompanhamento em D+2, D+7 e D+30, respostas estruturadas, data prevista e alerta. |
| `incident_reports` | Febre, sangramento, dor, secreção em curativo ou outra intercorrência, com início, gravidade informada e observação. |
| `consents` | Versões dos termos e da privacidade aceitas, data e hospital derivado do perfil. |
| `push_subscriptions` | Inscrição de notificações por aparelho, pertencente somente ao usuário. |
| `guides` | Orientações e checklists globais ou do hospital, módulo, responsável, revisão, versão e situação. |
| `guide_steps` | Passos ordenados, título e instrução de cada orientação/checklist. |

Todos os itens clínicos possuem autor de criação e alteração e respectivas datas. Os instantes são armazenados em `timestamptz` (UTC).

## Regras de acesso (RLS)

As 13 tabelas têm RLS ativado. Não há acesso anônimo às tabelas.

### Planos, itens e horários

- Paciente, cuidador vinculado e administrador do hospital podem **ler** somente registros do paciente e hospital permitidos.
- Somente administrador do hospital pode **criar e editar**, e apenas para pacientes vinculados ao próprio hospital.
- Não há permissão de exclusão para usuários autenticados.

### Registros de cuidados

- Paciente, cuidador vinculado e equipe autorizada podem **ler e inserir** confirmações apenas para o paciente permitido.
- Usuários autenticados **não podem alterar nem excluir** esses registros.

### Cuidadores

- Paciente e cuidadores veem somente os vínculos permitidos.
- O próprio paciente ou o administrador do hospital pode adicionar e remover vínculos.
- Não há edição direta dos vínculos por usuários autenticados.

### Modelos de plano

- Somente administradores do próprio hospital podem ler, criar, editar e excluir modelos e seus itens.

### Check-ins e intercorrências

- Paciente e cuidadores vinculados leem e respondem somente os próprios check-ins.
- Paciente e cuidadores podem relatar intercorrências; somente o administrador do hospital pode atualizá-las.
- Não há exclusão por usuários autenticados.

### Consentimentos e notificações

- O usuário registra e lê os próprios consentimentos; o administrador do hospital vinculado também pode lê-los.
- Consentimentos não podem ser alterados ou excluídos pelos usuários.
- Cada usuário gerencia somente as inscrições de notificação dos próprios aparelhos.

### Orientações e checklists

- Usuários autenticados leem conteúdos globais ativos e conteúdos do hospital ao qual estão vinculados.
- Somente administradores gerenciam orientações e passos do próprio hospital.
- Conteúdos globais não podem ser editados por administradores hospitalares.

## Proteções automáticas

- Hospital e paciente de itens, horários, registros e check-ins são derivados do plano/item pai, impedindo que o usuário informe outro hospital.
- Datas dos check-ins são calculadas a partir da alta.
- O consentimento herda o hospital do perfil do usuário.
- Funções internas de auditoria e sincronização não são executáveis por usuários comuns.
- A verificação interna de administrador hospitalar também deixou de ser executável por visitantes anônimos.

## Conteúdo migrado

- **8 orientações**, com **42 passos**.
- **6 checklists**, com **16 itens**.
- Total confirmado no banco: **14 conteúdos e 58 passos**.
- As telas de orientação e checklist agora leem esse conteúdo do banco.

## Verificações realizadas

- Compilação: aprovada.
- Testes existentes: **15 testes aprovados**.
- A verificação de estilo encontrou 11 erros já existentes em arquivos fora do escopo desta fase (tipagem e regras de lint); eles não impedem a compilação.
- Sessão real de administrador: painel e tela de convites abriram sem erros de execução.
- Consulta autenticada: 14 conteúdos e 58 passos retornados.
- Consulta sem login: nenhum conteúdo retornado.
- Permissão anônima da função interna removida e confirmada no banco.

## Limite da validação

As telas de paciente não foram percorridas com uma sessão de paciente nesta revisão, para não criar nem alterar contas e dados de teste. O acesso autenticado ao conteúdo foi validado com sua conta de administradora.

## Próxima etapa, somente após aprovação

Fase 2: aba **Plano de cuidados** no cadastro do paciente, permitindo à equipe listar, adicionar, editar, duplicar e encerrar itens prescritos, configurar horários e aplicar modelos por tipo de alta.
