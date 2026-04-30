// Structured logger — prefixes every line with ISO timestamp + level tag.
// Keeps prod logs grep-friendly without pulling in a full logging library.

const timestamp = () => new Date().toISOString();

const logger = {
  info: (...args) => console.log(`[${timestamp()}] [INFO]`, ...args),
  warn: (...args) => console.warn(`[${timestamp()}] [WARN]`, ...args),
  error: (...args) => console.error(`[${timestamp()}] [ERROR]`, ...args),
  debug: (...args) => {
    if (process.env.DEBUG === 'true') {
      console.log(`[${timestamp()}] [DEBUG]`, ...args);
    }
  },
  payload: (label, data) => {
    console.log(`[${timestamp()}] [PAYLOAD] ${label}:`);
    console.log(JSON.stringify(data, null, 2));
  },
};

module.exports = logger;
