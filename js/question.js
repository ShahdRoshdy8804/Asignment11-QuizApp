import soundManager from "./sound-manager.js";

export class Question {
    constructor(container, questionData, options = {}) {
        this.container = container;
        this.questionData = questionData;

        this.questionNumber = options.questionNumber || 1;
        this.totalQuestions = options.totalQuestions || 10;

        this.score = options.score || 0;

        this.category = questionData.category || "";
        this.difficulty = questionData.difficulty || "";

        this.onAnswer = options.onAnswer || (() => {});
        this.onTimeUp = options.onTimeUp || (() => {});

        this.timeRemaining = 15;
        this.timerInterval = null;
        this.answered = false;

        this.question = this.decodeHTML(questionData.question);
        this.correctAnswer = this.decodeHTML(
            questionData.correct_answer
        );

        this.answers = [
            ...questionData.incorrect_answers.map(answer =>
                this.decodeHTML(answer)
            ),
            this.correctAnswer
        ];

        this.shuffleAnswers();

        this.handleClick = this.handleClick.bind(this);
        this.handleKeyboard = this.handleKeyboard.bind(this);
    }

    decodeHTML(value) {
        const textarea = document.createElement("textarea");

        textarea.innerHTML = value;

        return textarea.value;
    }

    escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[character];
        });
    }

    shuffleAnswers() {
        for (let i = this.answers.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));

            [this.answers[i], this.answers[j]] =
                [this.answers[j], this.answers[i]];
        }
    }

    render() {
        const letters = ["A", "B", "C", "D"];

        const answersHTML = this.answers.map((answer, index) => {
            return `
                <button class="answer-btn" data-index="${index}">
                    <span class="answer-letter">
                        ${letters[index]}
                    </span>

                    <span class="answer-text">
                        ${this.escapeHTML(answer)}
                    </span>
                </button>
            `;
        }).join("");

        const keyRange = this.answers.length === 2
            ? "1 - 2"
            : "1 - 4";

        this.container.innerHTML = `
            <div class="game-card question-card">

                <div class="xp-bar-container">

                    <div class="xp-bar-header">
                        <span class="xp-label">
                            Question ${this.questionNumber}
                            of ${this.totalQuestions}
                        </span>

                        <span class="xp-value">
                            ${Math.round(
                                (this.questionNumber / this.totalQuestions) * 100
                            )}%
                        </span>
                    </div>

                    <div class="xp-bar">
                        <div
                            class="xp-bar-fill"
                            style="width: ${
                                (this.questionNumber / this.totalQuestions) * 100
                            }%"
                        ></div>
                    </div>

                </div>

                <div class="stats-row">

                    <span class="stat-badge">
                        ${this.escapeHTML(this.category)}
                    </span>

                    <span class="stat-badge">
                        ${this.escapeHTML(this.difficulty)}
                    </span>

                    <div class="timer">
                        <i class="fa-regular fa-clock"></i>

                        <span class="timer-value">
                            ${this.timeRemaining}
                        </span>
                    </div>

                    <div class="score-item">
                        Score:
                        <span class="score-item-value">
                            ${this.score}
                        </span>
                    </div>

                </div>

                <h2 class="question-text">
                    ${this.escapeHTML(this.question)}
                </h2>

                <div class="answers-grid">
                    ${answersHTML}
                </div>

                <p class="keyboard-hint">
                    Press ${keyRange} on your keyboard to answer
                </p>

                <div class="answer-feedback"></div>

            </div>
        `;

        this.container.addEventListener("click", this.handleClick);

        document.addEventListener("keydown", this.handleKeyboard);

        this.startTimer();
    }

    handleClick(event) {
        const button = event.target.closest(".answer-btn");

        if (!button || this.answered) return;

        const index = Number(button.dataset.index);

        this.checkAnswer(this.answers[index], button);
    }

    handleKeyboard(event) {
        if (this.answered) return;

        if (
            ["INPUT", "TEXTAREA", "SELECT"].includes(
                document.activeElement.tagName
            )
        ) {
            return;
        }

        if (event.repeat) return;

        const index = Number(event.key) - 1;

        if (
            Number.isInteger(index) &&
            index >= 0 &&
            index < this.answers.length
        ) {
            const button = this.container.querySelector(
                `.answer-btn[data-index="${index}"]`
            );

            this.checkAnswer(this.answers[index], button);
        }
    }

    startTimer() {
        const timerElement = this.container.querySelector(".timer-value");
        const timerContainer = this.container.querySelector(".timer");

        this.timerInterval = setInterval(() => {
            this.timeRemaining--;

            if (timerElement) {
                timerElement.textContent = this.timeRemaining;
            }

            if (this.timeRemaining <= 5 && timerContainer) {
                timerContainer.classList.add("warning");
            }

            if (this.timeRemaining <= 0) {
                this.timeUp();
            }
        }, 1000);
    }

    checkAnswer(selectedAnswer, selectedButton) {
        if (this.answered) return;

        this.answered = true;

        this.stopTimer();

        const isCorrect = selectedAnswer === this.correctAnswer;

        const buttons = this.container.querySelectorAll(".answer-btn");

        buttons.forEach(button => {
            button.disabled = true;

            const answerIndex = Number(button.dataset.index);

            if (this.answers[answerIndex] === this.correctAnswer) {
                button.classList.add("correct");
            }
        });

        const feedback = this.container.querySelector(
            ".answer-feedback"
        );

        if (isCorrect) {
            selectedButton.classList.add("correct");

            feedback.textContent = "Correct Answer!";
            feedback.className = "answer-feedback correct-feedback";

            soundManager.playCorrect();
        } else {
            selectedButton.classList.add("wrong");

            feedback.textContent = "Wrong Answer!";
            feedback.className = "answer-feedback wrong-feedback";

            soundManager.playWrong();
        }

        this.onAnswer(isCorrect);
    }

    timeUp() {
        if (this.answered) return;

        this.answered = true;

        this.stopTimer();

        const buttons = this.container.querySelectorAll(".answer-btn");

        buttons.forEach(button => {
            button.disabled = true;

            const index = Number(button.dataset.index);

            if (this.answers[index] === this.correctAnswer) {
                button.classList.add("correct");
            }
        });

        const feedback = this.container.querySelector(
            ".answer-feedback"
        );

        feedback.textContent = "Time's Up!";
        feedback.className = "answer-feedback wrong-feedback";

        soundManager.playTimeUp();

        this.onTimeUp();
    }

    stopTimer() {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
    }

    destroy() {
        this.stopTimer();

        this.container.removeEventListener(
            "click",
            this.handleClick
        );

        document.removeEventListener(
            "keydown",
            this.handleKeyboard
        );
    }
}