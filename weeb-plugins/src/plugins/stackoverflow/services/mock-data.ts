/**
 * Dados mock para o plugin Stack Overflow
 *
 * What the API answers, not the card's data: the mock goes through the same code as a real
 * answer. In the card's format it hid that the tags came from the wrong endpoint.
 */

import type { StackOverflowTopTag, StackOverflowUser } from "./fetchData"

const USER_ID = 123456

const topTag = (
  tag_name: string,
  [answer_count, answer_score]: [number, number],
  [question_count, question_score]: [number, number]
): StackOverflowTopTag => ({ user_id: USER_ID, answer_count, answer_score, question_count, question_score, tag_name })

export function getMockStackOverflowAnswers(): { user: Partial<StackOverflowUser>; topTags: StackOverflowTopTag[] } {
  return {
    user: {
      user_id: USER_ID,
      reputation: 5927,
      reputation_change_month: 0,
      badge_counts: { gold: 0, silver: 1, bronze: 135 },
      answer_count: 234,
      question_count: 156,
    },
    topTags: [
      topTag("bison", [31, 79], [0, 0]),
      topTag("flex-lexer", [28, 71], [9, 12]),
      topTag("c", [22, 41], [0, 0]),
      topTag("c++", [17, 36], [0, 0]),
      topTag("lex", [12, 34], [21, 30]),
    ],
  }
}
