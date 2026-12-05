import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacidade",
  description: "Saiba como o RoadMath trata o progresso de estudo e os dados da conta.",
  robots: { index: false, follow: false },
};

const sectionClass = "space-y-2";
const headingClass = "text-xl font-semibold tracking-tight";
const linkClass = "rounded-sm text-primary underline underline-offset-4";

export default function PrivacyPage() {
  return (
    <article className="max-w-[68ch] space-y-8 text-base leading-7">
      <header className="space-y-3">
        <h1 className="text-[2rem] leading-tight font-semibold tracking-tight sm:text-[2.75rem]">Aviso de privacidade</h1>
        <p>
          O RoadMath é gratuito e pode ser usado sem cadastro. Quando disponível, a conta é opcional e
          permite sincronizar o progresso entre dispositivos.
        </p>
      </header>

      <section className={sectionClass}>
        <h2 className={headingClass}>O que fica no seu navegador</h2>
        <p>
          O navegador guarda seu progresso, as respostas corrigidas, os tempos do cronômetro, os rascunhos
          da lousa e a preferência de tema. Sem conta, as estatísticas usam o histórico deste navegador.
          Ao confirmar uma resposta, o site envia ao servidor a questão e a alternativa escolhida para receber
          a correção.
        </p>
      </section>

      <section className={sectionClass}>
        <h2 className={headingClass}>Conta, sincronização e importação</h2>
        <p>
          Se você escolher entrar, o Google confirma sua identidade e fornece ao Supabase Auth seu
          identificador, e-mail e dados básicos de perfil, como nome e foto, quando disponíveis. O RoadMath
          mostra seu e-mail, usa um identificador para vincular seu progresso e usa cookies para manter a sessão.
        </p>
        <p>
          A conta guarda as questões respondidas, as alternativas escolhidas, os resultados, as datas, a
          dificuldade, o assunto disponível e o tempo, se registrado. Você pode copiar o histórico deste
          navegador para a conta mediante confirmação. O servidor confere os acertos e mantém identificadas
          as respostas importadas. Os tempos importados são medições locais e ficam fora das médias.
        </p>
        <p>
          Os rascunhos e cronômetros em andamento ficam no dispositivo. Se a sessão expirar, esses dados
          e as respostas pendentes da conta ficam separados do histórico de visitante e podem ser retomados
          ao entrar na mesma conta, enquanto ainda estiverem disponíveis no navegador.
        </p>
      </section>

      <section className={sectionClass}>
        <h2 className={headingClass}>Retenção e exclusão</h2>
        <p>
          Nas configurações do navegador, abra a área de privacidade ou de dados de sites. Procure por{" "}
          <strong className="font-medium">roadmath.vercel.app</strong>, apague os dados do site e recarregue a página.
          Isso remove o progresso local, os tempos, os rascunhos, os cookies e as preferências desse navegador.
          Repita em cada navegador ou dispositivo que você usou.
        </p>
        <p>
          Ao reconhecer um novo dia de desafio, o RoadMath remove os rascunhos e cronômetros em andamento
          de dias anteriores quando consegue acessar o armazenamento. O histórico de visitante e a preferência
          de tema ficam no navegador até que os dados locais sejam apagados. O histórico sincronizado fica
          vinculado à conta.
        </p>
        <p>
          Em <strong className="font-medium">Conta</strong>, você pode excluir a conta do RoadMath após reconfirmar
          sua identidade com o Google. A exclusão remove o cadastro e as respostas sincronizadas, inclusive as
          importadas, da base ativa. Também remove os dados locais da conta no navegador usado para a exclusão.
          A conta do Google e o histórico de visitante permanecem. A retenção de registros técnicos e eventuais
          cópias de segurança segue as configurações e políticas dos serviços envolvidos.
        </p>
      </section>

      <section className={sectionClass}>
        <h2 className={headingClass}>Hospedagem e dados técnicos</h2>
        <p>
          A Vercel hospeda o site. O Supabase fornece autenticação, banco de dados e armazenamento de
          figuras. O Google verifica a identidade quando você escolhe entrar. Os provedores podem tratar
          registros técnicos de acesso, como endereço IP, horário, página solicitada e erros, para operar
          e proteger seus serviços.
        </p>
        <p>
          Usamos o Vercel Web Analytics para medir o tráfego, como visualizações de páginas, tipo de
          dispositivo e localização aproximada. A medição não usa cookies de analytics nem envia
          eventos personalizados, e-mails ou identificadores de contas. Páginas com parâmetros na URL
          e rotas de retorno da autenticação ficam fora da coleta.
        </p>
        <p>
          Saiba mais nos avisos de privacidade da <a className={linkClass} href="https://vercel.com/legal/privacy-notice">Vercel</a>,
          {" do "}<a className={linkClass} href="https://supabase.com/privacy">Supabase</a>{" e do "}
          <a className={linkClass} href="https://policies.google.com/privacy?hl=pt-BR">Google</a>.
        </p>
      </section>

      <section className={sectionClass}>
        <h2 className={headingClass}>Crianças e adolescentes</h2>
        <p>
          O RoadMath também é utilizado por estudantes menores de idade. Para resolver as questões, o site
          não pede nome, idade, data de nascimento nem e-mail. Se tiver dúvidas sobre seus dados, você pode
          pedir ajuda a um adulto de confiança. Pais e responsáveis também podem entrar em contato.
        </p>
      </section>

      <section className={sectionClass}>
        <h2 className={headingClass}>Seus direitos e como exercê-los</h2>
        <p>
          Você pode pedir confirmação de tratamento, acesso aos seus dados, correção e informações sobre
          compartilhamento. Quando aplicável, também pode pedir portabilidade, anonimização, bloqueio ou
          eliminação, opor-se ao tratamento ou solicitar revisão de uma decisão tomada apenas por meios
          automatizados. Quando o tratamento depender de consentimento, você pode perguntar sobre as
          consequências de não fornecê-lo, revogá-lo e pedir a eliminação dos dados, conforme a LGPD.
        </p>
        <p>
          Para conhecer todos os direitos ou saber como apresentar uma petição, consulte a{" "}
          <a className={linkClass} href="https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados/direito-dos-titulares">orientação da ANPD</a>.
        </p>
      </section>

      <section className={sectionClass}>
        <h2 className={headingClass}>Responsabilidade e contato</h2>
        <p>O RoadMath é um projeto educacional independente, gratuito e mantido de forma privada.</p>
        <p>
          Para exercer seus direitos relacionados à proteção de dados pessoais, entre em contato pelo e-mail{" "}
          <a className={linkClass + " inline-block max-w-full wrap-anywhere"} href="mailto:kuhora123@gmail.com">kuhora123@gmail.com</a>.
        </p>
        <p>
          Envie apenas as informações necessárias para explicar a solicitação e nunca compartilhe senhas.
          Usamos seu e-mail e o conteúdo da mensagem para responder e acompanhar o pedido. Conservamos
          a correspondência enquanto for necessária para esse atendimento, para comprovar a resposta
          ou para cumprir uma obrigação legal aplicável.
        </p>
      </section>
    </article>
  );
}
