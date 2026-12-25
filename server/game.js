class GameManager {

    constructor() {
        this.currentQuestion = null;
        this.questionNumber = 0;
        this.buzzOrder = [];

        // true = nobody can buzz
        // false = players can buzz
        this.buzzerLocked = true;

        // true = a question is currently running
        this.roundActive = false;
    }


    // ========================================
    // START QUESTION
    // ========================================

    startQuestion(question = null) {

    // First question starts at 1.
    // After a reset, keep the same question number.
    if (this.questionNumber === 0) {
        this.questionNumber = 1;
    }

    this.currentQuestion = question;

    this.buzzOrder = [];

    this.roundActive = true;

    this.buzzerLocked = false;
}


    // ========================================
    // PLAYER BUZZ
    // ========================================

    buzz(playerNumber) {

        // No active question
        if (!this.roundActive) {

            return {
                success: false,
                message: "Question is not active."
            };
        }


        // Host has locked the buzzer
        if (this.buzzerLocked) {

            return {
                success: false,
                message: "Buzzer is locked."
            };
        }


        const player =
            String(playerNumber);


        // Prevent duplicate buzz
        if (
            this.buzzOrder.includes(player)
        ) {

            return {
                success: false,
                message: "You already buzzed."
            };
        }


        // Add player to order
        this.buzzOrder.push(player);


        return {
            success: true,

            position:
                this.buzzOrder.length,

            playerNumber:
                player
        };
    }


    // ========================================
    // LOCK BUZZER
    // ========================================

    lockBuzzer() {

        this.buzzerLocked = true;
    }
    openBuzzer() {

    if (!this.roundActive) {
        return false;
    }

    this.buzzerLocked = false;

    return true;
}


    // ========================================
    // UNLOCK BUZZER
    // ========================================

    unlockBuzzer() {

        if (!this.roundActive) {
            return;
        }

        this.buzzerLocked = false;
    }


    // ========================================
    // RESET ROUND
    // ========================================

    resetRound() {

        this.buzzOrder = [];

        // IMPORTANT:
        // Reset does NOT start a question.
        this.roundActive = false;

        // Buzzer stays locked.
        this.buzzerLocked = true;
    }


    // ========================================
    // END ROUND
    // ========================================

    endRound() {

        this.roundActive = false;

        this.buzzerLocked = true;
    }


    // ========================================
    // NEXT QUESTION
    // ========================================

    nextQuestion(question = null) {

        this.questionNumber++;

        this.currentQuestion = question;

        this.buzzOrder = [];

        // Next question starts immediately.
        this.roundActive = true;

        // Buzzer opens for the new question.
        this.buzzerLocked = false;
    }


    // ========================================
    // GET GAME STATE
    // ========================================

    getState() {

        return {

            questionNumber:
                this.questionNumber,

            currentQuestion:
                this.currentQuestion,

            buzzOrder:
                [...this.buzzOrder],

            buzzerLocked:
                this.buzzerLocked,

            roundActive:
                this.roundActive
        };
    }


    // ========================================
    // FIRST BUZZER
    // ========================================

    getFirstBuzzer() {

        if (
            this.buzzOrder.length === 0
        ) {

            return null;
        }


        return this.buzzOrder[0];
    }
}


module.exports = GameManager;