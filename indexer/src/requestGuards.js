export const MAX_RAW_TOPICS = 16;
export const MAX_TOPIC_LENGTH = 128;

export function validateRawTopics(topics) {
  if (!Array.isArray(topics)) {
    return { valid: false, error: "topics must be an array" };
  }
  if (topics.length > MAX_RAW_TOPICS) {
    return { valid: false, error: `topics count exceeds ${MAX_RAW_TOPICS}` };
  }
  for (const item of topics) {
    if (typeof item !== "string" || item.length > MAX_TOPIC_LENGTH) {
      return { valid: false, error: `each topic must be a string <= ${MAX_TOPIC_LENGTH} chars` };
    }
  }
  return { valid: true, error: null };
}
