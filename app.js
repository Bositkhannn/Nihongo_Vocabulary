// app.js
// ====== STATE & ELEMENT REFERENCES ======
// Get elements from the HTML
const homeScreen = document.getElementById('home-screen');
const unitScreen = document.getElementById('unit-screen');
const gameScreen = document.getElementById('game-screen');
const unitListDiv = document.getElementById('unit-list');
const unitTitle = document.getElementById('unit-title');
const backButton = document.getElementById('back-button');

// Game-specific elements (we'll populate these later)
const gameContent = document.getElementById('game-screen');

// Application State
let currentUnitData = null; // Holds the data for the currently selected unit
let currentGameType = null; // 'flashcards', 'matching', 'writing'
let currentGameState = {}; // Will hold state specific to the current game

// ====== CORE NAVIGATION & INITIALIZATION ======
// 1. Populate the Home Screen with Unit Buttons
function loadUnitList() {
    unitListDiv.innerHTML = ''; // Clear it first
    allVocabulary.forEach(unit => {
        const button = document.createElement('button');
        button.className = 'unit-btn';
        button.textContent = unit.unitNumber; // Just show the unit number
        button.title = unit.unitName; 
        button.addEventListener('click', () => openUnit(unit));
        unitListDiv.appendChild(button);
    });
}

// 2. Open a Unit's Menu
function openUnit(unitData) {
    currentUnitData = unitData;

    // Split the unitName for the new title format "Unit X - Name"
    const titleParts = unitData.unitName.split(' - ');
    const numberPart = titleParts[0];
    const namePart = titleParts[1] || '';

    document.querySelector('.unit-number').textContent = numberPart;
    document.querySelector('.unit-name').textContent = namePart;

    // Switch screens
    homeScreen.classList.add('hidden');
    unitScreen.classList.remove('hidden');
    gameScreen.classList.add('hidden');
}

// 3. Go back to the Home Screen from Unit Menu
backButton.addEventListener('click', goBackHome);

function goBackHome() {
    unitScreen.classList.add('hidden');
    gameScreen.classList.add('hidden');
    homeScreen.classList.remove('hidden');
    // Clear any ongoing game state
    currentGameState = {};
}

// 4. Listen for clicks on the game buttons
document.querySelectorAll('.menu-btn').forEach(button => {
    button.addEventListener('click', (e) => {
        currentGameType = e.target.closest('.menu-btn').dataset.game;
        openGame(currentGameType);
    });
});

// 5. Open a Game
function openGame(gameType) {
    currentGameType = gameType;
    // Hide unit menu, show game screen
    unitScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    gameContent.innerHTML = ''; // Clear previous game

    // Add a back button to the game screen
    const gameBackButton = document.createElement('button');
    gameBackButton.className = 'circle-back-btn';
    gameBackButton.textContent = '←';
    gameBackButton.addEventListener('click', () => {
        // Go back to the unit menu, not all the way home
        gameScreen.classList.add('hidden');
        unitScreen.classList.remove('hidden');
        currentGameState = {};
    });
    gameContent.appendChild(gameBackButton);

    // Initialize the specific game
    switch (gameType) {
        case 'flashcards':
            startFlashcards();
            break;
        case 'matching':
            startMatchingGame();
            break;
        case 'writing':
            startWritingQuiz();
            break;
        default:
            gameContent.innerHTML += `<p>Error: Game type not found.</p>`;
    }
}

// ====== GAME MODULES ======
// ------- FLASHCARDS GAME -------
function startFlashcards() {
    const vocab = currentUnitData.vocabulary;
    // Initialize game state
    currentGameState = {
        index: 0,
        isFlipped: false,
        vocabList: [...vocab] // Create a copy
    };

    const card = document.createElement('div');
    card.id = 'flashcard';
    card.className = 'flashcard';
    card.innerHTML = `
        <div class="flashcard-inner">
            <div class="flashcard-front">
                <div class="flashcard-text">${vocab[0].japanese}</div>
                <div class="flashcard-kana">${vocab[0].kana || ''}</div>
            </div>
            <div class="flashcard-back">
                <div class="flashcard-text">${vocab[0].meaning}</div>
            </div>
        </div>
        <div class="flashcard-controls">
            <button id="prev-card">← Prev</button>
            <button id="flip-card">Flip</button>
            <button id="next-card">Next →</button>
        </div>
        <div class="flashcard-progress">1 / ${vocab.length}</div>
    `;
    gameContent.appendChild(card);

    // Add game title
    const gameTitle = document.createElement('h2');
    gameTitle.textContent = 'Flashcards';
    gameTitle.style.textAlign = 'center';
    gameTitle.style.marginBottom = '1rem';
    gameContent.insertBefore(gameTitle, card);

    // Event Listeners for card controls
    document.getElementById('flip-card').addEventListener('click', flipFlashcard);
    document.getElementById('next-card').addEventListener('click', () => navigateFlashcard(1));
    document.getElementById('prev-card').addEventListener('click', () => navigateFlashcard(-1));

    // Also flip on card click
    document.getElementById('flashcard').addEventListener('click', (e) => {
        // Only flip if the click wasn't on a button
        if (e.target.tagName !== 'BUTTON') {
            flipFlashcard();
        }
    });
}

function flipFlashcard() {
    const cardInner = document.querySelector('.flashcard-inner');
    currentGameState.isFlipped = !currentGameState.isFlipped;
    if (currentGameState.isFlipped) {
        cardInner.style.transform = 'rotateY(180deg)';
    } else {
        cardInner.style.transform = 'rotateY(0deg)';
    }
}

function navigateFlashcard(direction) {
    const newIndex = currentGameState.index + direction;
    const vocab = currentGameState.vocabList;

    // Check bounds
    if (newIndex >= 0 && newIndex < vocab.length) {
        currentGameState.index = newIndex;
        currentGameState.isFlipped = false; // Reset to front on new card

        // Update card content
        document.querySelector('.flashcard-front .flashcard-text').textContent = vocab[newIndex].japanese;
        document.querySelector('.flashcard-front .flashcard-kana').textContent = vocab[newIndex].kana || '';
        document.querySelector('.flashcard-back .flashcard-text').textContent = vocab[newIndex].meaning;
        document.querySelector('.flashcard-inner').style.transform = 'rotateY(0deg)'; // Reset rotation
        document.querySelector('.flashcard-progress').textContent = `${newIndex + 1} / ${vocab.length}`;
    }
}

// ------- MATCHING GAME (Duolingo Tap-the-Pairs Style) -------
function startMatchingGame() {
    const vocab = currentUnitData.vocabulary;

    // Initialize game state
    currentGameState = {
        selectedCard: null,
        matchedPairs: 0,
        totalPairs: 5, // Show only 5 words at a time
        usedWords: new Set()
    };

    // Create game UI
    const gameContainer = document.createElement('div');
    gameContainer.className = 'matching-game';
    
    const gameTitle = document.createElement('h2');
    gameTitle.textContent = 'Matching Game';
    gameTitle.className = 'game-title';
    gameContainer.appendChild(gameTitle);
    
    const instructions = document.createElement('div');
    instructions.className = 'matching-instructions';
    instructions.innerHTML = '<i class="fas fa-info-circle"></i> Tap a Japanese word and then its English meaning';
    gameContainer.appendChild(instructions);
    
    const grid = document.createElement('div');
    grid.className = 'matching-grid';
    grid.id = 'matching-grid';
    gameContainer.appendChild(grid);
    
    const progressInfo = document.createElement('div');
    progressInfo.className = 'matching-progress';
    progressInfo.innerHTML = `<p>Pairs matched: <span id="pairs-matched">0</span> / <span id="total-pairs">${currentGameState.totalPairs}</span></p>`;
    gameContainer.appendChild(progressInfo);
    
    const controls = document.createElement('div');
    controls.className = 'matching-controls';
    controls.innerHTML = `
        <button class="btn btn-primary" id="next-set-btn">Next 5 Words</button>
        <button class="btn btn-secondary" id="end-session-btn">End Session</button>
    `;
    gameContainer.appendChild(controls);
    
    const sessionComplete = document.createElement('div');
    sessionComplete.className = 'session-complete hidden';
    sessionComplete.id = 'session-complete';
    sessionComplete.innerHTML = `
        <h3>Session Complete! 🎉</h3>
        <p>You've matched all words in this unit.</p>
        <button class="btn btn-primary" id="new-session-btn">Start New Session</button>
    `;
    gameContainer.appendChild(sessionComplete);
    
    gameContent.appendChild(gameContainer);

    // Load the first set of words
    loadNewMatchingSet();

    // Add event listeners
    document.getElementById('next-set-btn').addEventListener('click', loadNewMatchingSet);
    document.getElementById('end-session-btn').addEventListener('click', showSessionComplete);
    document.getElementById('new-session-btn').addEventListener('click', startMatchingGame);
}

function loadNewMatchingSet() {
    const vocab = currentUnitData.vocabulary;
    const grid = document.getElementById('matching-grid');
    
    // Clear previous set
    grid.innerHTML = '';
    currentGameState.selectedCard = null;
    currentGameState.matchedPairs = 0;
    document.getElementById('pairs-matched').textContent = '0';
    
    // Get 5 random words that haven't been used yet
    const availableWords = vocab.filter(word => !currentGameState.usedWords.has(word.japanese));
    
    if (availableWords.length === 0) {
        showSessionComplete();
        return;
    }
    
    const randomWords = [];
    const count = Math.min(5, availableWords.length);
    
    for (let i = 0; i < count; i++) {
        const randomIndex = Math.floor(Math.random() * availableWords.length);
        const word = availableWords[randomIndex];
        
        if (!randomWords.includes(word)) {
            randomWords.push(word);
            currentGameState.usedWords.add(word.japanese);
        }
    }
    
    // Create two arrays: Japanese words and English meanings
    let japaneseItems = [];
    let englishItems = [];
    
    randomWords.forEach(word => {
        japaneseItems.push({
            text: word.japanese,
            kana: word.kana || '',
            type: 'japanese',
            pair: word.meaning
        });
        
        englishItems.push({
            text: word.meaning,
            type: 'meaning',
            pair: word.japanese
        });
    });
    
    // Combine and shuffle the items
    let allItems = [...japaneseItems, ...englishItems];
    allItems = shuffleArray(allItems);
    
    // Create cards for the grid
    allItems.forEach((item, index) => {
        const card = document.createElement('div');
        card.className = 'match-card';
        card.dataset.index = index;
        card.dataset.type = item.type;
        card.dataset.text = item.text;
        card.dataset.pair = item.pair;
        
        let displayText = item.text;
        if (item.type === 'japanese' && item.kana) {
            displayText = `${item.text}<br><span class="match-kana">${item.kana}</span>`;
        }
        
        card.innerHTML = `<div class="match-card-content">${displayText}</div>`;
        card.addEventListener('click', () => handleCardClick(card));
        
        grid.appendChild(card);
    });
    
    // Update UI
    document.getElementById('total-pairs').textContent = count.toString();
    currentGameState.totalPairs = count;
}

function handleCardClick(card) {
    // Ignore if already matched or selected
    if (card.classList.contains('correct') || card.classList.contains('selected')) {
        return;
    }
    
    // If no card is selected yet, select this one
    if (currentGameState.selectedCard === null) {
        card.classList.add('selected');
        currentGameState.selectedCard = card;
        return;
    }
    
    // If the same card is clicked again, deselect it
    if (currentGameState.selectedCard === card) {
        card.classList.remove('selected');
        currentGameState.selectedCard = null;
        return;
    }
    
    // Check if the two selected cards are a match
    const firstCard = currentGameState.selectedCard;
    const secondCard = card;
    
    const isMatch = 
        (firstCard.dataset.type === 'japanese' && secondCard.dataset.type === 'meaning' && 
         firstCard.dataset.text === secondCard.dataset.pair) ||
        (firstCard.dataset.type === 'meaning' && secondCard.dataset.type === 'japanese' && 
         secondCard.dataset.text === firstCard.dataset.pair);
    
    if (isMatch) {
        // Correct match
        firstCard.classList.add('correct');
        secondCard.classList.add('correct');
        
        currentGameState.matchedPairs++;
        document.getElementById('pairs-matched').textContent = currentGameState.matchedPairs.toString();
        
        // Check if all pairs are matched
        if (currentGameState.matchedPairs === currentGameState.totalPairs) {
            setTimeout(() => {
                // All pairs matched, prepare for next set
                document.getElementById('matching-grid').innerHTML = '';
                currentGameState.matchedPairs = 0;
            }, 1000);
        }
    } else {
        // Incorrect match
        firstCard.classList.add('incorrect');
        secondCard.classList.add('incorrect');
        
        // Reset after a short delay
        setTimeout(() => {
            firstCard.classList.remove('selected', 'incorrect');
            secondCard.classList.remove('incorrect');
        }, 1000);
    }
    
    // Reset selection
    currentGameState.selectedCard = null;
}

function showSessionComplete() {
    document.getElementById('session-complete').classList.remove('hidden');
}

function shuffleArray(array) {
    // Fisher-Yates shuffle algorithm
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

// ------- WRITING QUIZ -------
function startWritingQuiz() {
    const vocab = currentUnitData.vocabulary;
    // Initialize game state
    currentGameState = {
        index: 0,
        vocabList: shuffleArray([...vocab]), // Shuffle for random order
        userAnswer: '',
        score: 0
    };

    const quizContainer = document.createElement('div');
    quizContainer.className = 'writing-quiz';
    quizContainer.innerHTML = `
        <h2>Writing Quiz</h2>
        <div class="quiz-question">What is the Japanese for: <strong>${vocab[0].meaning}</strong></div>
        <input type="text" class="quiz-input" placeholder="Type the Japanese word" id="quiz-answer">
        <div class="quiz-feedback" id="quiz-feedback"></div>
        <button id="check-answer">Check Answer</button>
        <button id="next-question" class="hidden">Next Question →</button>
        <div class="flashcard-progress">1 / ${vocab.length}</div>
    `;
    gameContent.appendChild(quizContainer);

    // Focus on the input field
    document.getElementById('quiz-answer').focus();

    // Event listeners
    document.getElementById('check-answer').addEventListener('click', checkWritingAnswer);
    document.getElementById('next-question').addEventListener('click', nextWritingQuestion);
    
    // Also check answer on Enter key
    document.getElementById('quiz-answer').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            checkWritingAnswer();
        }
    });
}

function checkWritingAnswer() {
    const userInput = document.getElementById('quiz-answer').value.trim();
    const currentWord = currentGameState.vocabList[currentGameState.index];
    const feedbackElement = document.getElementById('quiz-feedback');
    
    // Simple validation - could be enhanced with more sophisticated checking
    if (userInput === currentWord.japanese || userInput === currentWord.kana) {
        feedbackElement.textContent = 'Correct! ✅';
        feedbackElement.className = 'quiz-feedback correct';
        currentGameState.score++;
    } else {
        feedbackElement.textContent = `Incorrect. The answer is: ${currentWord.japanese}${currentWord.kana ? ' (' + currentWord.kana + ')' : ''}`;
        feedbackElement.className = 'quiz-feedback incorrect';
    }
    
    // Show next button, hide check button
    document.getElementById('check-answer').classList.add('hidden');
    document.getElementById('next-question').classList.remove('hidden');
}

function nextWritingQuestion() {
    currentGameState.index++;
    const vocab = currentGameState.vocabList;
    
    if (currentGameState.index < vocab.length) {
        // Update to next question
        document.querySelector('.quiz-question').innerHTML = `What is the Japanese for: <strong>${vocab[currentGameState.index].meaning}</strong>`;
        document.getElementById('quiz-answer').value = '';
        document.getElementById('quiz-feedback').textContent = '';
        document.getElementById('quiz-feedback').className = 'quiz-feedback';
        document.getElementById('check-answer').classList.remove('hidden');
        document.getElementById('next-question').classList.add('hidden');
        document.querySelector('.flashcard-progress').textContent = `${currentGameState.index + 1} / ${vocab.length}`;
        document.getElementById('quiz-answer').focus();
    } else {
        // Quiz completed
        gameContent.innerHTML += `
        <div class="game-complete-message">
            <h3>Quiz Complete! 🎓</h3>
            <p>Your score: ${currentGameState.score} / ${vocab.length}</p>
            <button onclick="openGame('writing')">Try Again</button>
            <button onclick="goBackHome()">Choose Another Unit</button>
        </div>`;
    }
}

// ====== INITIALIZE THE APPLICATION ======
// Start the app when the page loads
document.addEventListener('DOMContentLoaded', loadUnitList);