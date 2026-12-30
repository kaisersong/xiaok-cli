export class NeedsUserQuestionCorrelator {
    currentByTaskId = new Map();
    questionsById = new Map();
    publish(question) {
        this.currentByTaskId.set(question.taskId, question);
        this.questionsById.set(question.questionId, question);
    }
    answer(taskId, answer) {
        const current = this.currentByTaskId.get(taskId);
        const question = this.questionsById.get(answer.questionId);
        if (!question || question.taskId !== taskId) {
            return { status: 'not_found' };
        }
        if (!current || current.questionId !== answer.questionId) {
            return { status: 'stale', question };
        }
        this.currentByTaskId.delete(taskId);
        return {
            status: 'accepted',
            question,
            answer,
        };
    }
    clear(taskId, questionId) {
        if (this.currentByTaskId.get(taskId)?.questionId === questionId)
            this.currentByTaskId.delete(taskId);
        if (this.questionsById.get(questionId)?.taskId === taskId)
            this.questionsById.delete(questionId);
    }
    getCurrent(taskId) {
        return this.currentByTaskId.get(taskId);
    }
}
