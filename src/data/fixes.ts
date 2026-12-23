/**
 * Suggested fixes. None of them is in the project.
 * The bug lab shows them, and experiments/run.mjs applies exactly these edits to a copy of the
 * project before measuring "with the fix", so what you read is what was run.
 */
export interface Edit {
  /** Path from the root of the project. */
  path: string;
  /** Lines to replace, inclusive, as numbered in the original file. */
  from: number;
  to: number;
  with: string;
}

export interface Fix {
  id: string;
  edits: Edit[];
}

const BE = 'Day09/src';
const FE = '09frontend/src';

export const FIXES: Fix[] = [
  {
    id: 'one-user',
    edits: [
      {
        path: `${BE}/Models/user.js`,
        from: 35,
        to: 43,
        with: `    problemSolved: [
      {
        type: Schema.Types.ObjectId,
        ref: "problem",
      },
    ],`,
      },
    ],
  },
  {
    id: 'always-solved',
    edits: [
      {
        path: `${BE}/controllers/userSubmission.js`,
        from: 92,
        to: 95,
        with: `    if (status === "accepted") {
      await User.updateOne(
        { _id: userId },
        { $addToSet: { problemSolved: problemId } }
      );
    }`,
      },
    ],
  },
  {
    id: 'swapped-verdicts',
    edits: [
      {
        path: `${BE}/controllers/userSubmission.js`,
        from: 68,
        to: 76,
        with: `      } else if (test.status_id == 4) {
        status = "wrong";
      } else {
        status = "error";
        errorMessage =
          test.compile_output || test.stderr || test.status.description;
      }`,
      },
    ],
  },
  {
    id: 'no-wait',
    edits: [
      {
        path: `${BE}/utils/problemUtility.js`,
        from: 43,
        to: 47,
        with: `const waiting = (timer) =>
  new Promise((resolve) => setTimeout(resolve, timer));`,
      },
    ],
  },
  {
    id: 'ai-crash',
    edits: [{ path: `${BE}/controllers/solveDoubt.js`, from: 90, to: 90, with: `    await main();` }],
  },
  {
    id: 'redis-crash',
    edits: [
      {
        path: `${BE}/config/redis.js`,
        from: 12,
        to: 12,
        with: `redisClient.on("error", (err) => console.error("Redis:", err.message));

module.exports = redisClient;`,
      },
    ],
  },
  {
    id: 'late-chat',
    edits: [
      {
        path: `${FE}/components/ChatAi.jsx`,
        from: 25,
        to: 33,
        with: `    const next = [
      ...messages,
      { role: "user", parts: [{ text: data.message }] },
    ];
    setMessages(next);
    reset();

    try {
      const response = await axiosClient.post("/ai/chat", {
        messages: next,`,
      },
      {
        path: `${BE}/controllers/solveDoubt.js`,
        from: 19,
        to: 20,
        with: `[EXAMPLES]: \${JSON.stringify(testCases)}
[startCode]: \${JSON.stringify(startCode)}`,
      },
    ],
  },
  {
    id: 'create-form',
    edits: [
      { path: `${BE}/Models/problem.js`, from: 20, to: 20, with: `    enum: ["array", "linkedList", "graph", "tree", "dp"],` },
      { path: `${BE}/Models/problem.js`, from: 33, to: 33, with: `      explanation: {` },
      { path: `${FE}/components/AdminPanel.jsx`, from: 33, to: 33, with: `        language: z.enum(["cpp", "java", "javascript"]),` },
      {
        path: `${FE}/components/AdminPanel.jsx`,
        from: 59,
        to: 61,
        with: `        { language: "cpp", initialCode: "" },
        { language: "java", initialCode: "" },
        { language: "javascript", initialCode: "" },`,
      },
    ],
  },
  {
    id: 'blank-history',
    edits: [
      {
        path: `${BE}/controllers/userProblem.js`,
        from: 227,
        to: 229,
        with: `    res.status(200).send(ans);`,
      },
    ],
  },
  {
    id: 'demoted-admin',
    edits: [
      {
        path: `${BE}/middleware/adminMiddleware.js`,
        from: 20,
        to: 24,
        with: `    if (!result) {
      throw new Error("User Doesn't Exist");
    }

    if (result.role != "admin") throw new Error("Invalid Token");`,
      },
    ],
  },
];

export const fixById = (id: string): Fix => {
  const fix = FIXES.find((f) => f.id === id);
  if (!fix) throw new Error(`No fix called ${id}`);
  return fix;
};
