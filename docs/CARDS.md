# Course records

`src/topics.json` stores [course, reference, Atlas lesson label in English, PDF page]. The three `cardsCODE.json` files use syllabus references as keys and the following ordered fields.

1. Short Chinese title
2. Selected concept and conditions in Chinese
3. Equivalent English explanation
4. Formula
5. Example
6. Suggested prerequisite in the same course, or empty
7. Calculator expression
8. Calculator action

`src/course.js` joins these records. Core can reuse an Extended card for shared foundational content and rewrites its suggested prerequisite to the Core level. The short-answer and advanced links use an exact course and section match. `node scripts/coverage.js` regenerates the inventories. The automated check verifies references and runnable demonstrations. It does not certify syllabus completeness or correctness of every explanatory sentence.
