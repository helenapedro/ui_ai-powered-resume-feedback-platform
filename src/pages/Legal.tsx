import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LegalLinks } from '@/components/LegalLinks';
import { useLanguage } from '@/contexts/LanguageContext';

type LegalPageType = 'privacy' | 'terms';

interface LegalPageProps {
  type: LegalPageType;
}

type LegalSection = {
  title: string;
  body: string[];
};

const updatedAt = { en: 'June 13, 2026', pt: '13 de junho de 2026' };

const content: Record<LegalPageType, Record<'en' | 'pt', {
  eyebrow: string;
  title: string;
  intro: string;
  updated: string;
  sections: LegalSection[];
}>> = {
  privacy: {
    en: {
      eyebrow: 'Privacy',
      title: 'Privacy Policy',
      intro: 'This policy explains how Resume Feedback handles personal data when you create an account, upload resumes, request AI feedback, manage comments, or share review links.',
      updated: `Last updated: ${updatedAt.en}`,
      sections: [
        {
          title: 'Data we collect',
          body: [
            'Account data such as email address, password hash, sign-in status, Google sign-in identifiers, role, creation date, and last login date.',
            'Profile data such as full name, phone number, bio, and profile image when you choose to provide it.',
            'Resume data such as uploaded PDF files, filenames, file size, content type, checksums, extracted text used for analysis, version history, comments, and share-link settings.',
            'Technical and security data such as IP address, user agent, access audit events, JWT session data, language preference, and pinned resume preferences.',
          ],
        },
        {
          title: 'How we use data',
          body: [
            'We use your data to provide authentication, resume upload and preview, version tracking, AI feedback, progress comparison, comments, controlled sharing, account management, security, abuse prevention, debugging, and support.',
            'When you upload a resume, the system may extract text from the PDF and send relevant excerpts to an AI provider to generate feedback and version-to-version progress analysis.',
          ],
        },
        {
          title: 'Service providers',
          body: [
            'The platform may use infrastructure and service providers such as hosting platforms, database providers, AWS S3 for file storage, Google Identity Services for Google sign-in, AI providers such as OpenAI, Azure OpenAI, or Google Gemini, and grounding/search services such as Azure AI Search when enabled.',
            'Shared resume previews or downloads may use time-limited storage URLs when files are stored in S3.',
          ],
        },
        {
          title: 'Sharing and public links',
          body: [
            'When you create a share link, anyone with the link may view the shared resume according to the permissions, expiration, download setting, and usage limit you configure.',
            'Share-link access may be audited with event type, success or failure, IP address, user agent, timestamp, and related resume information.',
          ],
        },
        {
          title: 'Retention and deletion',
          body: [
            'You may deactivate or delete your account from the profile area. Deactivation disables account access while data is retained for possible reactivation.',
            'Account deletion removes your owned resumes and related files where possible, deletes related AI artifacts, and anonymizes historical comments you made on resumes owned by other users to preserve discussion integrity.',
          ],
        },
        {
          title: 'Your choices',
          body: [
            'You can avoid uploading sensitive information that is not needed for resume review, revoke share links, delete resumes, update profile data, deactivate your account, or request account deletion.',
            'For privacy requests, contact feedback@hmpedro.com.',
          ],
        },
      ],
    },
    pt: {
      eyebrow: 'Privacidade',
      title: 'Política de Privacidade',
      intro: 'Esta política explica como o Resume Feedback trata dados pessoais quando você cria uma conta, carrega CVs, solicita feedback de IA, gere comentários ou partilha links de revisão.',
      updated: `Última atualização: ${updatedAt.pt}`,
      sections: [
        {
          title: 'Dados que recolhemos',
          body: [
            'Dados de conta, como email, hash da palavra-passe, estado de login, identificadores do login com Google, papel, data de criação e último login.',
            'Dados de perfil, como nome completo, telefone, bio e imagem de perfil quando você decide fornecê-los.',
            'Dados de CV, como PDFs carregados, nomes de ficheiro, tamanho, tipo de conteúdo, checksums, texto extraído para análise, histórico de versões, comentários e configurações de links de partilha.',
            'Dados técnicos e de segurança, como endereço IP, user-agent, eventos de auditoria de acesso, dados de sessão JWT, preferência de idioma e preferências de CVs fixados.',
          ],
        },
        {
          title: 'Como usamos os dados',
          body: [
            'Usamos os dados para autenticação, upload e pré-visualização de CVs, histórico de versões, feedback de IA, comparação de progresso, comentários, partilha controlada, gestão de conta, segurança, prevenção de abuso, depuração e suporte.',
            'Quando você carrega um CV, o sistema pode extrair texto do PDF e enviar trechos relevantes a um provedor de IA para gerar feedback e análise de progresso entre versões.',
          ],
        },
        {
          title: 'Fornecedores de serviço',
          body: [
            'A plataforma pode usar fornecedores de infraestrutura e serviços, como hospedagem, bases de dados, AWS S3 para armazenamento de ficheiros, Google Identity Services para login com Google, provedores de IA como OpenAI, Azure OpenAI ou Google Gemini, e serviços de grounding/pesquisa como Azure AI Search quando ativados.',
            'Pré-visualizações ou downloads de CVs partilhados podem usar URLs temporárias de armazenamento quando os ficheiros estão no S3.',
          ],
        },
        {
          title: 'Partilha e links públicos',
          body: [
            'Quando você cria um link de partilha, qualquer pessoa com o link pode visualizar o CV partilhado de acordo com as permissões, expiração, configuração de download e limite de usos definidos por você.',
            'O acesso por link pode ser auditado com tipo de evento, sucesso ou falha, endereço IP, user-agent, timestamp e informações relacionadas ao CV.',
          ],
        },
        {
          title: 'Retenção e eliminação',
          body: [
            'Você pode desativar ou eliminar a conta na área de perfil. A desativação bloqueia o acesso enquanto os dados são mantidos para possível reativação.',
            'A eliminação da conta remove os CVs de sua propriedade e ficheiros relacionados quando possível, elimina artefatos de IA relacionados e anonimiza comentários históricos feitos por você em CVs de outros usuários para preservar a integridade da discussão.',
          ],
        },
        {
          title: 'Suas escolhas',
          body: [
            'Você pode evitar carregar informações sensíveis que não sejam necessárias para a revisão do CV, revogar links de partilha, eliminar CVs, atualizar dados de perfil, desativar a conta ou solicitar eliminação da conta.',
            'Para pedidos de privacidade, contacte feedback@hmpedro.com.',
          ],
        },
      ],
    },
  },
  terms: {
    en: {
      eyebrow: 'Terms',
      title: 'Terms of Service',
      intro: 'These terms describe the rules for using Resume Feedback and the responsibilities that apply when you upload resumes, request AI feedback, and share review links.',
      updated: `Last updated: ${updatedAt.en}`,
      sections: [
        {
          title: 'Use of the service',
          body: [
            'Resume Feedback is provided to help users organize resume versions, generate AI-assisted feedback, compare progress, and collect comments from reviewers.',
            'You are responsible for the information you upload, the people you share links with, and the comments or content you submit through the service.',
          ],
        },
        {
          title: 'Accounts and access',
          body: [
            'You must provide accurate account information and keep your login credentials secure.',
            'You may create, revoke, expire, or limit share links. Anyone with a valid share link may access the shared resume according to the permissions attached to that link.',
          ],
        },
        {
          title: 'Uploaded content',
          body: [
            'You should only upload resumes or CVs that you have the right to process and share. Do not upload unlawful, harmful, or unrelated documents.',
            'You grant the platform permission to store, process, preview, extract text from, and analyze uploaded files as needed to provide the service.',
          ],
        },
        {
          title: 'AI feedback',
          body: [
            'AI feedback is generated automatically and may be incomplete, inaccurate, or unsuitable for your specific career goals.',
            'The service does not guarantee interviews, employment outcomes, recruiter approval, or professional career advice. You should review all suggestions before relying on them.',
          ],
        },
        {
          title: 'Acceptable use',
          body: [
            'Do not attempt to bypass access controls, abuse public links, scrape the service, overload the API, upload malicious files, impersonate others, or use the platform for unlawful activity.',
            'We may restrict, suspend, or remove access when needed to protect the service, users, or shared content.',
          ],
        },
        {
          title: 'Availability and changes',
          body: [
            'The service may change, become unavailable, or contain defects. Features may be modified or removed as the product evolves.',
            'These terms may be updated as the service changes. Continued use after updates means you accept the revised terms.',
          ],
        },
        {
          title: 'Contact',
          body: [
            'For questions about these terms or privacy requests, contact feedback@hmpedro.com.',
          ],
        },
      ],
    },
    pt: {
      eyebrow: 'Termos',
      title: 'Termos de Serviço',
      intro: 'Estes termos descrevem as regras de uso do Resume Feedback e as responsabilidades aplicáveis quando você carrega CVs, solicita feedback de IA e partilha links de revisão.',
      updated: `Última atualização: ${updatedAt.pt}`,
      sections: [
        {
          title: 'Uso do serviço',
          body: [
            'O Resume Feedback ajuda usuários a organizar versões de CV, gerar feedback assistido por IA, comparar progresso e recolher comentários de revisores.',
            'Você é responsável pelas informações que carrega, pelas pessoas com quem partilha links e pelos comentários ou conteúdos enviados pelo serviço.',
          ],
        },
        {
          title: 'Contas e acesso',
          body: [
            'Você deve fornecer informações corretas da conta e manter suas credenciais de acesso seguras.',
            'Você pode criar, revogar, expirar ou limitar links de partilha. Qualquer pessoa com um link válido pode acessar o CV partilhado conforme as permissões desse link.',
          ],
        },
        {
          title: 'Conteúdo carregado',
          body: [
            'Carregue apenas CVs que você tem direito de processar e partilhar. Não carregue documentos ilegais, nocivos ou sem relação com CVs.',
            'Você autoriza a plataforma a armazenar, processar, pré-visualizar, extrair texto e analisar ficheiros carregados conforme necessário para fornecer o serviço.',
          ],
        },
        {
          title: 'Feedback de IA',
          body: [
            'O feedback de IA é gerado automaticamente e pode ser incompleto, impreciso ou inadequado para seus objetivos profissionais específicos.',
            'O serviço não garante entrevistas, emprego, aprovação de recruiters ou aconselhamento profissional. Revise as sugestões antes de confiar nelas.',
          ],
        },
        {
          title: 'Uso aceitável',
          body: [
            'Não tente contornar controles de acesso, abusar de links públicos, fazer scraping, sobrecarregar a API, carregar ficheiros maliciosos, passar-se por outras pessoas ou usar a plataforma para atividade ilegal.',
            'Podemos restringir, suspender ou remover acesso quando necessário para proteger o serviço, usuários ou conteúdo partilhado.',
          ],
        },
        {
          title: 'Disponibilidade e mudanças',
          body: [
            'O serviço pode mudar, ficar indisponível ou conter defeitos. Funcionalidades podem ser alteradas ou removidas conforme o produto evolui.',
            'Estes termos podem ser atualizados conforme o serviço muda. O uso contínuo após atualizações significa aceitação dos termos revisados.',
          ],
        },
        {
          title: 'Contacto',
          body: [
            'Para perguntas sobre estes termos ou pedidos de privacidade, contacte feedback@hmpedro.com.',
          ],
        },
      ],
    },
  },
};

export default function LegalPage({ type }: LegalPageProps) {
  const { language, setLanguage } = useLanguage();
  const page = content[type][language];
  const nextLanguage = language === 'en' ? 'pt' : 'en';

  return (
    <main className="min-h-screen bg-muted/30">
      <header className="border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <FileText className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold text-primary">Resume Feedback</span>
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setLanguage(nextLanguage)}>
              {language === 'en' ? 'PT' : 'EN'}
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link to="/auth">{language === 'pt' ? 'Entrar' : 'Sign in'}</Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="container max-w-4xl px-4 py-10">
        <div className="mb-8">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-primary">{page.eyebrow}</p>
          <h1 className="text-3xl font-bold text-foreground sm:text-4xl">{page.title}</h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground">{page.intro}</p>
          <p className="mt-3 text-sm text-muted-foreground">{page.updated}</p>
        </div>

        <Card className="border bg-background shadow-sm">
          <CardContent className="space-y-8 p-6 sm:p-8">
            {page.sections.map((section) => (
              <section key={section.title} className="space-y-3">
                <h2 className="text-xl font-semibold text-foreground">{section.title}</h2>
                <div className="space-y-3 text-sm leading-6 text-muted-foreground">
                  {section.body.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}
          </CardContent>
        </Card>
      </section>

      <footer className="border-t bg-background px-4 py-5">
        <LegalLinks />
      </footer>
    </main>
  );
}
