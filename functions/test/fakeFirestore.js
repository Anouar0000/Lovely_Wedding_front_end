/** Minimal in-memory Firestore: documents, "slug ==" queries and serialized transactions. */
const { FieldValue } = require("firebase-admin/firestore");

const ARRAY_UNION = FieldValue.arrayUnion("x").constructor;

function fakeFirestore() {
  const docs = new Map();
  let queue = Promise.resolve();

  const merge = (path, data) => {
    if (!docs.has(path)) throw new Error(`No document: ${path}`);
    const next = { ...docs.get(path) };
    Object.entries(data).forEach(([key, value]) => {
      next[key] =
        value instanceof ARRAY_UNION ? [...(next[key] || []), ...value.elements] : value;
    });
    docs.set(path, next);
  };

  const ref = (path) => ({
    id: path.split("/").pop(),
    path,
    get: async () => ({ exists: docs.has(path), id: path.split("/").pop(), data: () => docs.get(path) }),
    update: async (data) => merge(path, data),
  });

  return {
    docs,
    all: (name) => [...docs].filter(([path]) => path.startsWith(`${name}/`)).map(([, data]) => data),
    collection: (name) => ({
      doc: (id) => ref(`${name}/${id}`),
      where: () => ({ limit: () => ({ get: async () => ({ docs: [] }) }) }),
    }),
    runTransaction(work) {
      const run = async () => {
        const writes = [];
        const result = await work({
          get: (r) => r.get(),
          create: (r, data) => writes.push(() => {
            if (docs.has(r.path)) throw new Error(`Already exists: ${r.path}`);
            if (Object.values(data).includes(undefined)) throw new Error("undefined value");
            docs.set(r.path, data);
          }),
          update: (r, data) => writes.push(() => merge(r.path, data)),
        });
        const before = new Map(docs);
        try {
          writes.forEach((write) => write());
        } catch (err) {
          docs.clear();
          before.forEach((value, key) => docs.set(key, value));
          throw err;
        }
        return result;
      };
      queue = queue.then(run, run);
      return queue;
    },
  };
}

module.exports = { fakeFirestore };
