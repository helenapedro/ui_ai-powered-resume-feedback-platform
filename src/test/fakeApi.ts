import { vi } from 'vitest';

/**
 * In-memory stand-in for resume-api, with separate data per account.
 * It replaces fetch completely, so tests never reach a real backend.
 */

export interface FakeCall {
  route: string;
  /** Account whose token the request carried, or null. */
  account: string | null;
  body: Record<string, unknown>;
}

const AT = '2026-01-15T10:00:00Z';
const PASSWORD = 'correct-password';
const ACCOUNTS = ['alpha', 'beta'];

const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

const failure = (status: number, code: string) =>
  json(status, { status, code, message: `${code} from fake API`, traceId: '' });

let tokenCount = 0;

/** A JWT-shaped token, unique per sign-in like the real ones. */
export const issueToken = (name: string) =>
  `h.${btoa(JSON.stringify({ sub: `${name}-id`, email: `${name}@example.com`, n: ++tokenCount }))}.s`;

const accountOf = (token: string) =>
  (JSON.parse(atob(token.split('.')[1])) as { sub: string }).sub.replace('-id', '');

interface FakeProfileItem {
  category: string;
  fieldKey: string;
  factValue: string;
  originProposalId: string;
  updatedAt: string | null;
}

const SECTION_CATEGORIES: Record<string, string> = {
  education: 'EDUCATION',
  training: 'TRAINING',
  languages: 'LANGUAGE',
  skills: 'SKILL',
};

export function installFakeApi() {
  const profileItems: Record<string, FakeProfileItem[]> = { alpha: [], beta: [] };
  const addProfileItem = (
    name: string,
    category: string,
    fieldKey: string,
    factValue: string,
    originProposalId = `proposal-${profileItems[name].length + 1}`,
  ) => {
    const item = { category, fieldKey, factValue, originProposalId, updatedAt: null };
    profileItems[name].push(item);
    return item;
  };
  const sectionResponse = (item: FakeProfileItem) => ({
    originProposalId: item.originProposalId,
    section: Object.keys(SECTION_CATEGORIES).find(
      (kind) => SECTION_CATEGORIES[kind] === item.category,
    ),
    category: item.category,
    entry: item.factValue,
    item,
  });

  const calls: FakeCall[] = [];
  const refused = new Set<string>();
  const forbidden = new Set<string>();
  /** Holds back the answer to a route until the returned function runs. */
  const gates = new Map<string, Promise<void>>();
  const answered: string[] = [];

  const answer = (
    route: string,
    name: string | null,
    token: string | null,
    body: Record<string, unknown>,
  ): Response => {
    if (route.startsWith('POST /auth/')) {
      if (route === 'POST /auth/google') {
        return json(200, { accessToken: issueToken(accountOf(String(body.idToken))) });
      }
      const typed = String(body.email).split('@')[0];
      return ACCOUNTS.includes(typed) && body.password === PASSWORD
        ? json(200, { accessToken: issueToken(typed) })
        : failure(401, 'UNAUTHORIZED');
    }
    if (token && refused.has(token)) return failure(401, 'UNAUTHORIZED');

    if (route === 'GET /share/link') {
      return json(200, {
        resumeId: 'shared-resume',
        currentVersionId: 'v1',
        permission: 'COMMENT',
        allowDownload: false,
        expiresAt: null,
      });
    }
    // Spring answers a call without a token with 403.
    if (!name) return failure(403, 'FORBIDDEN');

    if (forbidden.has(route)) {
      return json(403, { status: 403, code: 'FORBIDDEN', message: `Refused: ${route}`, traceId: '' });
    }

    if (route === 'POST /career-profile/sections') {
      const category = SECTION_CATEGORIES[String(body.section)];
      const entry = String(body.entry).trim();
      if (!category || !entry) return failure(400, 'INVALID_PROFILE_FACTS');
      const existing = profileItems[name].find(
        (item) =>
          item.category === category && item.factValue.toLowerCase() === entry.toLowerCase(),
      );
      return json(201, sectionResponse(existing ?? addProfileItem(name, category, 'entry', entry)));
    }
    const sectionRoute = route.match(/^(PATCH|DELETE) \/career-profile\/sections\/(.+)$/);
    if (sectionRoute) {
      const item = profileItems[name].find((one) => one.originProposalId === sectionRoute[2]);
      if (!item) return failure(404, 'CAREER_SECTION_ENTRY_NOT_FOUND');
      if (sectionRoute[1] === 'DELETE') {
        profileItems[name] = profileItems[name].filter((one) => one !== item);
        return json(204);
      }
      item.factValue = String(body.entry).trim();
      item.updatedAt = AT;
      return json(200, sectionResponse(item));
    }

    const session = {
      sessionId: `${name}-session`,
      profileId: `${name}-profile`,
      status: 'IN_PROGRESS',
      sessionVersion: 1,
      createdAt: AT,
      updatedAt: AT,
      expiresAt: AT,
    };
    // Anything that names the other account's data is refused.
    const other = ACCOUNTS.find((a) => a !== name);
    if (route.includes(`/${other}-`)) return failure(403, 'FORBIDDEN');

    switch (route) {
      case 'GET /users/me':
        return json(200, { id: `${name}-id`, email: `${name}@example.com`, fullName: `${name} person` });
      case 'PATCH /users/me':
        return json(200, { id: `${name}-id`, email: `${name}@example.com`, ...body });
      case 'GET /resumes':
        return json(200, [
          { id: `${name}-resume`, title: `${name} resume`, currentVersionId: 'v1', createdAt: AT },
        ]);
      case `GET /resumes/${name}-resume`:
        return json(200, {
          resume: { id: `${name}-resume`, title: `${name} resume`, currentVersionId: 'v1', createdAt: AT },
          versions: [],
        });
      case `POST /resumes/${name}-resume/versions`:
        return json(200, { id: 'v2', versionNumber: 2 });
      case 'GET /career-profile':
        return json(200, { profileId: `${name}-profile`, status: 'ACTIVE', items: profileItems[name] });
      case 'POST /career-profile/sessions':
        return json(200, session);
      case `GET /career-profile/sessions/${name}-session`:
        return json(200, {
          ...session,
          messages: [
            {
              messageId: '1',
              sequence: 0,
              role: 'AGENT',
              responseType: 'MESSAGE',
              content: `question for ${name}`,
              correlationId: null,
              createdAt: AT,
            },
          ],
          pendingProposal: null,
          facts: {},
          language: null,
        });
      case 'GET /share/link/comments':
        return json(200, []);
    }
    if (route.startsWith('GET /resumes/') && route.endsWith('s')) return json(200, []);
    if (route.startsWith('GET /resumes/')) return failure(404, 'AI_FEEDBACK_NOT_FOUND');
    return json(200, {});
  };

  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const route = `${init.method ?? 'GET'} ${new URL(url).pathname.replace(/^\/api/, '')}`;
      const headers = (init.headers ?? {}) as Record<string, string>;
      const token = headers.Authorization?.replace('Bearer ', '') ?? null;
      const name = token ? accountOf(token) : null;
      const body = typeof init.body === 'string' ? JSON.parse(init.body) : {};
      calls.push({ route, account: name, body });
      const response = answer(route, name, token, body);
      await gates.get(route);
      answered.push(route);
      return response;
    }),
  );

  return {
    calls,
    answered,
    addProfileItem,
    callsTo: (route: string) => calls.filter((call) => call.route === route),
    refuse: (token: string) => refused.add(token),
    /** Refuses one action to a signed-in account, as for the read-only demo. */
    forbid: (route: string) => forbidden.add(route),
    hold(route: string): () => void {
      let release!: () => void;
      gates.set(route, new Promise((resolve) => (release = resolve)));
      return () => {
        gates.delete(route);
        release();
      };
    },
  };
}
