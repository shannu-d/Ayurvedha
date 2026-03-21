type Dosha = 'Vata' | 'Pitta' | 'Kapha';

type Scores = Record<Dosha, number>;

type QuizStatus = 'in-progress' | 'complete';

interface QuizOption {
  id: string;
  text: string;
  dosha: Dosha;
  points: number;
  nextQuestionId?: string;
}

interface QuizQuestion {
  id: string;
  question: string;
  category: string;
  options: QuizOption[];
}

export interface QuizAnswer {
  questionId: string;
  optionId: string;
  dosha: Dosha;
  points: number;
}

export interface DoshaQuizSession {
  version: string;
  askedQuestionIds: string[];
  answers: QuizAnswer[];
  scores: Scores;
  confidence: number;
  status: QuizStatus;
  dominantDosha?: string;
}

interface AnalyzeInput {
  session?: Partial<DoshaQuizSession>;
  answer?: {
    questionId: string;
    optionId: string;
  };
}

interface AnalyzeOutput {
  session: DoshaQuizSession;
  nextQuestion: {
    id: string;
    question: string;
    category: string;
    options: Array<{ id: string; text: string; dosha: Dosha }>;
  } | null;
  isComplete: boolean;
  result?: {
    dosha: string;
    scores: Scores;
    confidence: number;
    answeredCount: number;
    questionPath: string[];
    version: string;
  };
}

const QUIZ_VERSION = 'adaptive-v1';
const START_QUESTION_ID = 'q_body_frame';
const MIN_QUESTIONS = 8;
const MAX_QUESTIONS = 12;
const TARGET_CONFIDENCE = 0.74;

const QUESTION_BANK: Record<string, QuizQuestion> = {
  q_body_frame: {
    id: 'q_body_frame',
    question: 'How would you describe your body frame?',
    category: 'body',
    options: [
      { id: 'v_thin', text: 'Thin, light, hard to gain weight', dosha: 'Vata', points: 3, nextQuestionId: 'q_skin_vata' },
      { id: 'p_medium', text: 'Medium, muscular, athletic build', dosha: 'Pitta', points: 3, nextQuestionId: 'q_skin_pitta' },
      { id: 'k_large', text: 'Large, solid, gain weight easily', dosha: 'Kapha', points: 3, nextQuestionId: 'q_skin_kapha' },
    ],
  },
  q_skin_vata: {
    id: 'q_skin_vata',
    question: 'Your skin is most often:',
    category: 'body',
    options: [
      { id: 'sv_dry', text: 'Dry, rough, and gets chapped easily', dosha: 'Vata', points: 3, nextQuestionId: 'q_digestion' },
      { id: 'sv_warm', text: 'Warm, sensitive, prone to redness', dosha: 'Pitta', points: 2, nextQuestionId: 'q_digestion' },
      { id: 'sv_smooth', text: 'Smooth, thick, and slightly oily', dosha: 'Kapha', points: 2, nextQuestionId: 'q_digestion' },
    ],
  },
  q_skin_pitta: {
    id: 'q_skin_pitta',
    question: 'Your skin reacts mostly as:',
    category: 'body',
    options: [
      { id: 'sp_hot', text: 'Warm, oily, acne/rashes appear quickly', dosha: 'Pitta', points: 3, nextQuestionId: 'q_digestion' },
      { id: 'sp_dry', text: 'Sometimes dry and rough in weather change', dosha: 'Vata', points: 2, nextQuestionId: 'q_digestion' },
      { id: 'sp_cool', text: 'Cool, thick, and generally calm', dosha: 'Kapha', points: 2, nextQuestionId: 'q_digestion' },
    ],
  },
  q_skin_kapha: {
    id: 'q_skin_kapha',
    question: 'Your skin quality is mostly:',
    category: 'body',
    options: [
      { id: 'sk_oily', text: 'Thick, smooth, cool, and oily', dosha: 'Kapha', points: 3, nextQuestionId: 'q_digestion' },
      { id: 'sk_sensitive', text: 'Sensitive, warm, and inflamed at times', dosha: 'Pitta', points: 2, nextQuestionId: 'q_digestion' },
      { id: 'sk_rough', text: 'Dry, thin, and rough under stress', dosha: 'Vata', points: 2, nextQuestionId: 'q_digestion' },
    ],
  },
  q_digestion: {
    id: 'q_digestion',
    question: 'How is your digestion usually?',
    category: 'digestion',
    options: [
      { id: 'd_irregular', text: 'Irregular with gas/bloating', dosha: 'Vata', points: 3 },
      { id: 'd_sharp', text: 'Strong appetite, gets irritable if delayed', dosha: 'Pitta', points: 3 },
      { id: 'd_slow', text: 'Slow and steady, can skip meals', dosha: 'Kapha', points: 3 },
    ],
  },
  q_stress: {
    id: 'q_stress',
    question: 'Under stress, your first response is:',
    category: 'mind',
    options: [
      { id: 's_worry', text: 'Worry, anxiety, overthinking', dosha: 'Vata', points: 3 },
      { id: 's_irritate', text: 'Frustration, impatience, anger', dosha: 'Pitta', points: 3 },
      { id: 's_withdraw', text: 'Withdrawal, heaviness, low motivation', dosha: 'Kapha', points: 3 },
    ],
  },
  q_sleep: {
    id: 'q_sleep',
    question: 'How do you sleep?',
    category: 'sleep',
    options: [
      { id: 'sl_light', text: 'Light and easily disturbed', dosha: 'Vata', points: 3 },
      { id: 'sl_medium', text: 'Moderate but disturbed by mental pressure', dosha: 'Pitta', points: 3 },
      { id: 'sl_heavy', text: 'Deep and long, hard to wake up', dosha: 'Kapha', points: 3 },
    ],
  },
  q_energy: {
    id: 'q_energy',
    question: 'Your daytime energy pattern is:',
    category: 'energy',
    options: [
      { id: 'e_variable', text: 'Variable bursts then crashes', dosha: 'Vata', points: 3 },
      { id: 'e_focused', text: 'Strong and goal-focused', dosha: 'Pitta', points: 3 },
      { id: 'e_steady', text: 'Steady but slow to start', dosha: 'Kapha', points: 3 },
    ],
  },
  q_appetite: {
    id: 'q_appetite',
    question: 'How predictable is your appetite?',
    category: 'digestion',
    options: [
      { id: 'a_irregular', text: 'Irregular; often forget to eat', dosha: 'Vata', points: 3 },
      { id: 'a_strong', text: 'Strong and time-sensitive', dosha: 'Pitta', points: 3 },
      { id: 'a_mild', text: 'Mild and easy to postpone meals', dosha: 'Kapha', points: 3 },
    ],
  },
  q_memory: {
    id: 'q_memory',
    question: 'How does your memory work?',
    category: 'mind',
    options: [
      { id: 'm_fast', text: 'Learn quickly, forget quickly', dosha: 'Vata', points: 3 },
      { id: 'm_sharp', text: 'Sharp and accurate retention', dosha: 'Pitta', points: 3 },
      { id: 'm_long', text: 'Slow learning but long retention', dosha: 'Kapha', points: 3 },
    ],
  },
  q_weather: {
    id: 'q_weather',
    question: 'Which weather bothers you the most?',
    category: 'environment',
    options: [
      { id: 'w_windy', text: 'Cold and windy weather', dosha: 'Vata', points: 3 },
      { id: 'w_hot', text: 'Hot and humid weather', dosha: 'Pitta', points: 3 },
      { id: 'w_damp', text: 'Cold and damp weather', dosha: 'Kapha', points: 3 },
    ],
  },
  q_decision: {
    id: 'q_decision',
    question: 'How do you make decisions?',
    category: 'mind',
    options: [
      { id: 'de_quick', text: 'Quickly, but change often', dosha: 'Vata', points: 3 },
      { id: 'de_direct', text: 'Decisive, analytical, and direct', dosha: 'Pitta', points: 3 },
      { id: 'de_slow', text: 'Slowly, then stay committed', dosha: 'Kapha', points: 3 },
    ],
  },
  q_joint: {
    id: 'q_joint',
    question: 'Your joints and body structure are usually:',
    category: 'body',
    options: [
      { id: 'j_crack', text: 'Light frame, cracking joints, dryness', dosha: 'Vata', points: 3 },
      { id: 'j_warm', text: 'Moderate build, heat/inflammation tendency', dosha: 'Pitta', points: 3 },
      { id: 'j_stable', text: 'Strong/padded joints, stable frame', dosha: 'Kapha', points: 3 },
    ],
  },
  q_tie_vp: {
    id: 'q_tie_vp',
    question: 'When overloaded, what happens first?',
    category: 'tiebreaker',
    options: [
      { id: 'tvp_v', text: 'Anxiety, restlessness, scattered thoughts', dosha: 'Vata', points: 4 },
      { id: 'tvp_p', text: 'Irritation, heat, perfection pressure', dosha: 'Pitta', points: 4 },
      { id: 'tvp_k', text: 'Heaviness and procrastination', dosha: 'Kapha', points: 1 },
    ],
  },
  q_tie_pk: {
    id: 'q_tie_pk',
    question: 'Your metabolism trend is closest to:',
    category: 'tiebreaker',
    options: [
      { id: 'tpk_p', text: 'Fast metabolism with heat sensitivity', dosha: 'Pitta', points: 4 },
      { id: 'tpk_k', text: 'Slower metabolism with heaviness tendency', dosha: 'Kapha', points: 4 },
      { id: 'tpk_v', text: 'Irregular metabolism with fluctuations', dosha: 'Vata', points: 1 },
    ],
  },
  q_tie_vk: {
    id: 'q_tie_vk',
    question: 'Which feels more true most days?',
    category: 'tiebreaker',
    options: [
      { id: 'tvk_v', text: 'Variable routine and light sleep', dosha: 'Vata', points: 4 },
      { id: 'tvk_k', text: 'Stable routine and heavy/slower rhythm', dosha: 'Kapha', points: 4 },
      { id: 'tvk_p', text: 'Goal-driven with heat/intensity', dosha: 'Pitta', points: 1 },
    ],
  },
};

const BASE_FLOW = ['q_digestion', 'q_stress', 'q_sleep', 'q_energy', 'q_appetite', 'q_memory', 'q_weather', 'q_decision', 'q_joint'];

const TIE_BREAKER_BY_PAIR: Record<string, string> = {
  'Pitta-Vata': 'q_tie_vp',
  'Vata-Pitta': 'q_tie_vp',
  'Kapha-Pitta': 'q_tie_pk',
  'Pitta-Kapha': 'q_tie_pk',
  'Kapha-Vata': 'q_tie_vk',
  'Vata-Kapha': 'q_tie_vk',
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getSortedScores(scores: Scores): Array<[Dosha, number]> {
  return (Object.entries(scores) as Array<[Dosha, number]>).sort((a, b) => b[1] - a[1]);
}

function computeConfidence(scores: Scores, answeredCount: number): number {
  const sorted = getSortedScores(scores);
  const top = sorted[0][1];
  const second = sorted[1][1];
  const total = scores.Vata + scores.Pitta + scores.Kapha;
  if (total <= 0) return 0;

  const gapRatio = (top - second) / total;
  const coverage = Math.min(1, answeredCount / 10);

  return Number(clamp(0.32 + gapRatio * 1.1 + coverage * 0.24, 0, 0.99).toFixed(2));
}

function getDominantDosha(scores: Scores): string {
  const sorted = getSortedScores(scores);
  const [first, second, third] = sorted;
  const total = scores.Vata + scores.Pitta + scores.Kapha;
  const closeThreshold = total * 0.12;

  if (total > 0 && Math.abs(first[1] - second[1]) <= closeThreshold) {
    if (Math.abs(first[1] - third[1]) <= closeThreshold) {
      return 'Tridoshic';
    }
    return `${first[0]}-${second[0]}`;
  }

  return first[0];
}

function isTie(scores: Scores): boolean {
  const sorted = getSortedScores(scores);
  return Math.abs(sorted[0][1] - sorted[1][1]) <= 2;
}

function getTopPair(scores: Scores): string {
  const sorted = getSortedScores(scores);
  return `${sorted[0][0]}-${sorted[1][0]}`;
}

function normalizeSession(session?: Partial<DoshaQuizSession>): DoshaQuizSession {
  return {
    version: QUIZ_VERSION,
    askedQuestionIds: session?.askedQuestionIds || [],
    answers: session?.answers || [],
    scores: {
      Vata: Number(session?.scores?.Vata || 0),
      Pitta: Number(session?.scores?.Pitta || 0),
      Kapha: Number(session?.scores?.Kapha || 0),
    },
    confidence: Number(session?.confidence || 0),
    status: (session?.status as QuizStatus) || 'in-progress',
    dominantDosha: session?.dominantDosha,
  };
}

function mapQuestionForClient(question: QuizQuestion) {
  return {
    id: question.id,
    question: question.question,
    category: question.category,
    options: question.options.map((option) => ({
      id: option.id,
      text: option.text,
      dosha: option.dosha,
    })),
  };
}

function applyAnswer(session: DoshaQuizSession, answer: { questionId: string; optionId: string }) {
  const question = QUESTION_BANK[answer.questionId];
  if (!question) {
    throw new Error('Invalid questionId');
  }

  const option = question.options.find((item) => item.id === answer.optionId);
  if (!option) {
    throw new Error('Invalid optionId');
  }

  if (session.answers.some((item) => item.questionId === answer.questionId)) {
    throw new Error('Question already answered');
  }

  session.answers.push({
    questionId: answer.questionId,
    optionId: answer.optionId,
    dosha: option.dosha,
    points: option.points,
  });

  session.askedQuestionIds.push(answer.questionId);
  session.scores[option.dosha] += option.points;
  session.confidence = computeConfidence(session.scores, session.answers.length);

  return option;
}

function selectNextQuestionId(session: DoshaQuizSession, fromOption?: QuizOption): string | null {
  if (fromOption?.nextQuestionId && !session.askedQuestionIds.includes(fromOption.nextQuestionId)) {
    return fromOption.nextQuestionId;
  }

  const unansweredBase = BASE_FLOW.find((questionId) => !session.askedQuestionIds.includes(questionId));
  if (unansweredBase && session.answers.length < MIN_QUESTIONS) {
    return unansweredBase;
  }

  if (isTie(session.scores)) {
    const pair = getTopPair(session.scores);
    const tieBreakerId = TIE_BREAKER_BY_PAIR[pair];
    if (tieBreakerId && !session.askedQuestionIds.includes(tieBreakerId)) {
      return tieBreakerId;
    }
  }

  const unansweredAny = Object.keys(QUESTION_BANK).find((questionId) => !session.askedQuestionIds.includes(questionId));
  return unansweredAny || null;
}

function shouldComplete(session: DoshaQuizSession): boolean {
  const enoughQuestions = session.answers.length >= MIN_QUESTIONS;
  const hitMax = session.answers.length >= MAX_QUESTIONS;
  const confident = session.confidence >= TARGET_CONFIDENCE && !isTie(session.scores);
  return hitMax || (enoughQuestions && confident);
}

export const doshaQuizService = {
  start(): AnalyzeOutput {
    const session = normalizeSession();
    const firstQuestion = QUESTION_BANK[START_QUESTION_ID];

    return {
      session,
      nextQuestion: mapQuestionForClient(firstQuestion),
      isComplete: false,
    };
  },

  analyze(input: AnalyzeInput): AnalyzeOutput {
    if (!input.answer && (!input.session || !input.session.answers?.length)) {
      return this.start();
    }

    const session = normalizeSession(input.session);

    let chosenOption: QuizOption | undefined;
    if (input.answer) {
      chosenOption = applyAnswer(session, input.answer);
    }

    session.dominantDosha = getDominantDosha(session.scores);

    if (shouldComplete(session)) {
      session.status = 'complete';
      return {
        session,
        nextQuestion: null,
        isComplete: true,
        result: {
          dosha: session.dominantDosha,
          scores: session.scores,
          confidence: session.confidence,
          answeredCount: session.answers.length,
          questionPath: session.askedQuestionIds,
          version: QUIZ_VERSION,
        },
      };
    }

    const nextQuestionId = selectNextQuestionId(session, chosenOption);
    if (!nextQuestionId) {
      session.status = 'complete';
      return {
        session,
        nextQuestion: null,
        isComplete: true,
        result: {
          dosha: session.dominantDosha,
          scores: session.scores,
          confidence: session.confidence,
          answeredCount: session.answers.length,
          questionPath: session.askedQuestionIds,
          version: QUIZ_VERSION,
        },
      };
    }

    session.status = 'in-progress';
    return {
      session,
      nextQuestion: mapQuestionForClient(QUESTION_BANK[nextQuestionId]),
      isComplete: false,
    };
  },
};
