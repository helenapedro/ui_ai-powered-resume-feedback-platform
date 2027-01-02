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
  createdAt: string;
  updatedAt: string | null;
}

interface FakeSession {
  sessionId: string;
  profileId: string;
  status: string;
  sessionVersion: number;
  messages: Record<string, unknown>[];
  pendingProposal: Record<string, unknown> | null;
  facts: Record<string, string>;
  topic?: string;
}

const SECTION_CATEGORIES: Record<string, string> = {
  education: 'EDUCATION',
  training: 'TRAINING',
  languages: 'LANGUAGE',
  skills: 'SKILL',
};

export function installFakeApi() {
  const profileItems: Record<string, FakeProfileItem[]> = { alpha: [], beta: [] };
  const summaries: Record<string, { summary: string | null; updatedAt: string | null }> = {
    alpha: { summary: null, updatedAt: null },
    beta: { summary: null, updatedAt: null },
  };
  const profileOf = (name: string) => ({
    profileId: `${name}-profile`,
    status: 'ACTIVE',
    ...summaries[name],
    items: profileItems[name],
  });
  const addProfileItem = (
    name: string,
    category: string,
    fieldKey: string,
    factValue: string,
    originProposalId = `proposal-${profileItems[name].length + 1}`,
  ) => {
    const item = {
      category,
      fieldKey,
      factValue,
      originProposalId,
      createdAt: AT,
      updatedAt: null,
    };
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
  const sessions: Record<string, FakeSession[]> = { alpha: [], beta: [] };
  /** What the next proposal on a topic other than a job contains. */
  const topicFacts: Record<string, string> = {};
  /** As before the server knew topics: every interview is about a job. */
  const server = { knowsTopics: true };
  /** Names on the accounts; null is an account without one. */
  const fullNames: Record<string, string | null> = { alpha: 'alpha person', beta: 'beta person' };
  /** What a share page and the owner's page list, as the server sends it. */
  const comments: Record<string, unknown>[] = [];
  const addSession = (name: string, topic = 'WORK_EXPERIENCE') => {
    const count = sessions[name].length;
    const session: FakeSession = {
      sessionId: `${name}-session${count ? `-${count + 1}` : ''}`,
      profileId: `${name}-profile`,
      status: count ? 'NOT_STARTED' : 'IN_PROGRESS',
      sessionVersion: count ? 0 : 1,
      messages: [],
      pendingProposal: null,
      facts: {},
      ...(server.knowsTopics ? { topic } : {}),
    };
    sessions[name].push(session);
    return session;
  };
  const say = (session: FakeSession, role: string, content: string, idempotencyKey?: string) =>
    session.messages.push({
      messageId: `${session.sessionId}-${session.messages.length}`,
      sequence: session.messages.length,
      role,
      responseType: 'MESSAGE',
      content,
      correlationId: null,
      createdAt: AT,
      idempotencyKey,
    });
  const isOver = (session: FakeSession) => ['COMPLETED', 'CANCELLED'].includes(session.status);
  const summary = ({ messages, pendingProposal, facts, ...rest }: FakeSession) => ({
    ...rest,
    createdAt: AT,
    updatedAt: AT,
    expiresAt: AT,
  });
  /** What happens to the next answers; without one they are replied to. */
  const turnOutcomes: ('agentDown' | 'lostResponse' | 'proposal')[] = [];

  const answerSession = (
    name: string,
    session: FakeSession,
    action: string,
    body: Record<string, unknown>,
  ): Response => {
    if (action === '') {
      const { messages, pendingProposal, facts } = session;
      return json(200, { ...summary(session), messages, pendingProposal, facts, language: null });
    }
    if (action === '/audio/synthesize') return new Response('RIFF fake speech');
    if (action === '/messages') {
      if (session.messages.some((one) => one.idempotencyKey === body.idempotencyKey)) {
        return json(200, summary(session));
      }
      if (body.expectedSessionVersion !== session.sessionVersion) return failure(409, 'CONFLICT');
      const outcome = turnOutcomes.shift();
      if (outcome === 'agentDown') return failure(503, 'AGENT_UNAVAILABLE');
      say(session, 'USER', String(body.message), String(body.idempotencyKey));
      say(session, 'AGENT', `reply for ${name}`);
      session.sessionVersion += 1;
      session.status = 'IN_PROGRESS';
      const isJob = (session.topic ?? 'WORK_EXPERIENCE') === 'WORK_EXPERIENCE';
      session.facts = isJob ? { employer: 'Contoso' } : { ...topicFacts };
      if (outcome === 'proposal') {
        if (isJob) {
          session.facts = {
            employer: 'Contoso',
            job_title: 'Engineer',
            start_date: 'March 2022',
            end_date: 'Present',
            responsibilities: '- Built things',
          };
        }
        session.status = 'AWAITING_CONFIRMATION';
        session.pendingProposal = {
          proposalId: `${session.sessionId}-proposal`,
          category: session.topic ?? 'WORK_EXPERIENCE',
          facts: session.facts,
          confirmationStatus: 'PENDING',
        };
      }
      if (outcome === 'lostResponse') throw new TypeError('Failed to fetch');
      return json(200, summary(session));
    }
    if (body.expectedSessionVersion !== session.sessionVersion) return failure(409, 'CONFLICT');
    session.sessionVersion += 1;
    session.pendingProposal = null;
    if (action === '/cancel') {
      session.status = 'CANCELLED';
    } else if (body.decision === 'REJECT') {
      session.status = 'IN_PROGRESS';
    } else if (session.topic && session.topic !== 'WORK_EXPERIENCE') {
      session.status = 'COMPLETED';
      const { entry } = (body.editedFacts as Record<string, string>) ?? session.facts;
      const added = entry
        .split('\n')
        .filter((line) => !profileItems[name].some((item) => item.factValue === line));
      added.forEach((line) => addProfileItem(name, session.topic!, 'entry', line));
      return json(200, { ...summary(session), confirmedFacts: added.length });
    } else {
      session.status = 'COMPLETED';
      Object.entries(session.facts).forEach(([key, value]) =>
        addProfileItem(name, 'WORK_EXPERIENCE', key, value, `${session.sessionId}-proposal`),
      );
    }
    return json(200, summary(session));
  };

  /** What Quick Build finds in any text, and what happens to the next reads. */
  const textImport = {
    experiences: [] as Record<string, string | null>[],
    sections: { education: [], training: [], languages: [], skills: [] } as Record<string, string[]>,
    language: 'en',
    outcomes: [] as ('inProgress' | 'agentDown')[],
    confirmFieldErrors: null as Record<string, string> | null,
    loseConfirmReply: false,
  };
  const imports = new Map<string, { id: string; confirmed: string | null }>();
  const answerImport = (route: string, name: string, body: Record<string, unknown>): Response => {
    if (route === 'POST /career-profile/import/text') {
      const outcome = textImport.outcomes.shift();
      if (outcome === 'inProgress') return failure(409, 'TEXT_IMPORT_IN_PROGRESS');
      if (outcome === 'agentDown') return failure(503, 'AGENT_UNAVAILABLE');
      const key = `${name}:${body.idempotencyKey}`;
      const known = imports.get(key);
      const row = known ?? { id: `import-${imports.size + 1}`, confirmed: null };
      imports.set(key, row);
      return json(201, {
        importId: row.id,
        status: row.confirmed ? 'CONFIRMED' : 'PENDING_REVIEW',
        language: textImport.language,
        experiences: textImport.experiences,
        sections: textImport.sections,
        created: !known,
      });
    }
    const row = [...imports.values()].find((one) => route.includes(`/${one.id}/`));
    if (!row) return failure(404, 'CAREER_TEXT_IMPORT_NOT_FOUND');
    if (textImport.confirmFieldErrors) {
      const fieldErrors = textImport.confirmFieldErrors;
      textImport.confirmFieldErrors = null;
      return json(400, { status: 400, code: 'VALIDATION_ERROR', message: '', details: { fieldErrors } });
    }
    const batch = JSON.stringify(body);
    if (row.confirmed && row.confirmed !== batch) return failure(409, 'TEXT_IMPORT_ALREADY_CONFIRMED');
    const experiences = body.experiences as Record<string, string>[];
    const entries = Object.entries(body.sections as Record<string, string[]>).flatMap(
      ([kind, own]) => own.map((entry) => [SECTION_CATEGORIES[kind], entry]),
    );
    if (!row.confirmed) {
      experiences.forEach((facts, index) =>
        Object.entries(facts).forEach(([key, value]) =>
          addProfileItem(name, 'WORK_EXPERIENCE', key, value, `${row.id}-job-${index}`),
        ),
      );
      entries.forEach(([category, entry]) => addProfileItem(name, category, 'entry', entry));
      row.confirmed = batch;
    }
    if (textImport.loseConfirmReply) {
      textImport.loseConfirmReply = false;
      throw new TypeError('Failed to fetch');
    }
    return json(200, {
      importId: row.id,
      confirmedExperiences: experiences.length,
      skippedDuplicates: 0,
      confirmedSections: entries.length,
      skippedSectionDuplicates: 0,
    });
  };

  /** What the next checks on a resume being created say; without one it is done. */
  const generationSteps: ('PROCESSING' | 'FAILED')[] = [];
  const generations: { jobId: string; owner: string; status: string }[] = [];
  const answerGeneration = (route: string, name: string): Response => {
    const reply = (job: (typeof generations)[number], status: number) =>
      json(status, {
        jobId: job.jobId,
        status: job.status,
        resumeId: job.status === 'DONE' ? `${name}-resume` : null,
        resumeVersionId: job.status === 'DONE' ? `version-of-${job.jobId}` : null,
        errorCode: null,
        errorDetail: null,
        createdAt: AT,
        finishedAt: job.status === 'DONE' ? AT : null,
      });
    const isActive = (job: (typeof generations)[number]) =>
      ['PENDING', 'PROCESSING'].includes(job.status);
    if (route === 'POST /career-profile/resume') {
      if (profileItems[name].length === 0) return failure(400, 'INVALID_REQUEST');
      let job = generations.find((one) => one.owner === name && isActive(one));
      if (!job) {
        job = { jobId: `job-${generations.length + 1}`, owner: name, status: 'PENDING' };
        generations.push(job);
      }
      return reply(job, 202);
    }
    const job = generations.find((one) => one.owner === name && route.endsWith(`/${one.jobId}`));
    if (!job) return failure(404, 'RESUME_GENERATION_JOB_NOT_FOUND');
    if (isActive(job)) job.status = generationSteps.shift() ?? 'DONE';
    return reply(job, 200);
  };

  ACCOUNTS.forEach((name) => say(addSession(name), 'AGENT', `question for ${name}`));

  const refused = new Set<string>();
  const forbidden = new Set<string>();
  const replies = new Map<string, { status: number; body: unknown }>();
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

    const set = replies.get(route);
    if (set) return json(set.status, set.body);
    if (forbidden.has(route)) {
      return json(403, { status: 403, code: 'FORBIDDEN', message: `Refused: ${route}`, traceId: '' });
    }

    if (route === 'POST /career-profile/sessions') {
      const topic = server.knowsTopics ? String(body.topic ?? 'WORK_EXPERIENCE') : undefined;
      const open = sessions[name].find((one) => !isOver(one) && one.topic === topic);
      return json(200, summary(open ?? addSession(name, topic)));
    }
    const sessionRoute = route.match(/^(GET|POST) \/career-profile\/sessions\/([^/]+)(.*)$/);
    const session = sessionRoute && sessions[name].find((one) => one.sessionId === sessionRoute[2]);
    if (session) return answerSession(name, session, sessionRoute[3], body);

    if (/ \/career-profile\/resume(\/|$)/.test(route)) return answerGeneration(route, name);
    if (route.startsWith('POST /career-profile/import/text')) return answerImport(route, name, body);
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

    // Anything that names the other account's data is refused.
    const other = ACCOUNTS.find((a) => a !== name);
    if (route.includes(`/${other}-`)) return failure(403, 'FORBIDDEN');

    switch (route) {
      case 'GET /users/me':
        return json(200, { id: `${name}-id`, email: `${name}@example.com`, fullName: fullNames[name] });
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
        return json(200, profileOf(name));
      case 'PUT /career-profile/summary':
        summaries[name] = {
          summary: (body.summary as string | null)?.trim() || null,
          updatedAt: new Date().toISOString(),
        };
        return json(200, profileOf(name));
      case 'GET /share/link/comments':
        return json(200, comments);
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
    fullNames,
    comments,
    turnOutcomes,
    topicFacts,
    /** Forgets the topics, also of the interviews that exist. */
    forgetTopics() {
      server.knowsTopics = false;
      Object.values(sessions).flat().forEach((one) => delete one.topic);
    },
    textImport,
    generationSteps,
    /** As when the resume it created was deleted. */
    deleteGenerations: () => generations.splice(0),
    callsTo: (route: string) => calls.filter((call) => call.route === route),
    refuse: (token: string) => refused.add(token),
    /** Refuses one action to a signed-in account, as for the read-only demo. */
    forbid: (route: string) => forbidden.add(route),
    /** Sets the answer to one route for a signed-in account. */
    reply: (route: string, status: number, body: unknown) => replies.set(route, { status, body }),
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
