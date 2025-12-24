// Diagrams data and utility functions
// This file contains information about all available diagrams

// Enhanced diagram data with more metadata for better matching
const allAvailableDiagrams = [
    {
        id: 'human-heart',
        name: 'Human Heart',
        page: 'human-heart.html',
        quizPage: 'human-heart-quiz.html',
        class: [8, 10, 12],
        subject: 'Biology',
        keywords: ['heart', 'cardiac', 'ventricle', 'atrium', 'valves', 'circulation', 'blood', 'aorta', 'pulmonary'],
        description: 'Structure of the human heart showing chambers, valves, and blood vessels'
    },
    {
        id: 'plant-cell',
        name: 'Plant Cell',
        page: 'plant-cell.html',
        quizPage: 'plant-cell-quiz.html',
        class: [8, 9, 11],
        subject: 'Biology',
        keywords: ['plant', 'cell', 'chloroplast', 'vacuole', 'cell wall', 'nucleus', 'mitochondria', 'cytoplasm'],
        description: 'Structure of a plant cell showing organelles and cell wall'
    },
    {
        id: 'human-eye',
        name: 'Human Eye',
        page: 'human-eye.html',
        quizPage: 'human-eye-quiz.html',
        class: [8, 10],
        subject: 'Biology',
        keywords: ['eye', 'retina', 'lens', 'cornea', 'pupil', 'iris', 'optic nerve', 'vision'],
        description: 'Structure of the human eye showing parts and their functions'
    },
    {
        id: 'skeletal-system',
        name: 'Skeletal System',
        page: 'skeletal-system.html',
        quizPage: 'skeletal-stytem-quiz.html',
        class: [6, 7, 8],
        subject: 'Biology',
        keywords: ['skeleton', 'bones', 'skull', 'spine', 'femur', 'ribs', 'skeletal', 'vertebrae'],
        description: 'Human skeletal system showing major bones'
    },
    {
        id: 'brain-structure',
        name: 'Brain Structure',
        page: 'brain-structure.html',
        quizPage: 'brain-structure-quiz.html',
        class: [10, 11, 12],
        subject: 'Biology',
        keywords: ['brain', 'cerebrum', 'cerebellum', 'medulla', 'nervous system', 'neurons', 'spinal cord'],
        description: 'Structure of the human brain showing different parts'
    }
];

// Function to search diagrams by name or keyword
function searchDiagrams(query) {
    if (!query || query.trim() === '') {
        return [];
    }
    
    const lowerQuery = query.toLowerCase().trim();
    const results = [];
    
    allAvailableDiagrams.forEach(diagram => {
        let score = 0;
        
        // Exact name match (highest priority)
        if (diagram.name.toLowerCase() === lowerQuery) {
            score += 100;
        }
        // Name starts with query
        else if (diagram.name.toLowerCase().startsWith(lowerQuery)) {
            score += 80;
        }
        // Name contains query
        else if (diagram.name.toLowerCase().includes(lowerQuery)) {
            score += 60;
        }
        
        // Check keywords
        diagram.keywords.forEach(keyword => {
            if (keyword === lowerQuery) {
                score += 50;
            } else if (keyword.startsWith(lowerQuery)) {
                score += 40;
            } else if (keyword.includes(lowerQuery)) {
                score += 20;
            }
        });
        
        // Check description
        if (diagram.description.toLowerCase().includes(lowerQuery)) {
            score += 10;
        }
        
        if (score > 0) {
            results.push({ ...diagram, score });
        }
    });
    
    // Sort by score (highest first)
    results.sort((a, b) => b.score - a.score);
    
    return results;
}

// Function to get diagram by ID
function getDiagramById(id) {
    return allAvailableDiagrams.find(diagram => diagram.id === id);
}

// Function to get diagrams by class
function getDiagramsByClass(classNumber) {
    return allAvailableDiagrams.filter(diagram => 
        diagram.class.includes(classNumber)
    );
}

// Function to get diagrams by subject
function getDiagramsBySubject(subject) {
    return allAvailableDiagrams.filter(diagram => 
        diagram.subject.toLowerCase() === subject.toLowerCase()
    );
}

// Advanced matching algorithm for image recognition
function matchDiagramByFeatures(features) {
    // features could include:
    // - detected text (OCR)
    // - detected shapes
    // - color patterns
    // - image similarity scores
    
    let bestMatch = null;
    let bestScore = 0;
    
    allAvailableDiagrams.forEach(diagram => {
        let score = 0;
        
        // If features contain text, match against keywords
        if (features.detectedText) {
            const text = features.detectedText.toLowerCase();
            diagram.keywords.forEach(keyword => {
                if (text.includes(keyword)) {
                    score += 10;
                }
            });
        }
        
        // If features contain shapes, match against expected shapes
        if (features.shapes && diagram.expectedShapes) {
            const shapeMatches = features.shapes.filter(shape => 
                diagram.expectedShapes.includes(shape)
            ).length;
            score += shapeMatches * 5;
        }
        
        // If features contain colors, match against expected colors
        if (features.dominantColors && diagram.expectedColors) {
            const colorMatches = features.dominantColors.filter(color =>
                diagram.expectedColors.includes(color)
            ).length;
            score += colorMatches * 3;
        }
        
        if (score > bestScore) {
            bestScore = score;
            bestMatch = diagram;
        }
    });
    
    // Return match only if confidence is high enough
    return bestScore > 15 ? bestMatch : null;
}

// Export functions for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        allAvailableDiagrams,
        searchDiagrams,
        getDiagramById,
        getDiagramsByClass,
        getDiagramsBySubject,
        matchDiagramByFeatures
    };
}