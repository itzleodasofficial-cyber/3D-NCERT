// Camera functionality for scanning 2D NCERT diagrams
document.addEventListener('DOMContentLoaded', function() {
    const cameraBtn = document.getElementById('cameraBtn');
    const cameraModal = document.getElementById('cameraModal');
    const cameraFeed = document.getElementById('cameraFeed');
    const canvas = document.getElementById('canvas');
    const captureBtn = document.getElementById('captureBtn');
    const closeCameraBtn = document.getElementById('closeCameraBtn');
    const fileUploadBtn = document.getElementById('fileUploadBtn');
    const fileInput = document.getElementById('fileInput');
    
    let stream = null;
    let capturedImage = null;

    // Available diagram images with their actual file paths for comparison
    const availableDiagrams = [
        { 
            name: 'Human Heart', 
            page: 'human-heart.html', 
            imagePath: 'assets/images/human-heart-placeholder.png',
            keywords: ['heart', 'cardiac', 'ventricle', 'atrium'] 
        },
        { 
            name: 'Plant Cell', 
            page: 'plant-cell.html', 
            imagePath: 'assets/images/plant_cell.png',
            keywords: ['cell', 'plant', 'chloroplast', 'vacuole', 'cell wall'] 
        },
        { 
            name: 'Human Eye', 
            page: 'human-eye.html', 
            imagePath: 'assets/images/eye.png',
            keywords: ['eye', 'retina', 'lens', 'cornea', 'pupil'] 
        },
        { 
            name: 'Skeletal System', 
            page: 'skeletal-system.html', 
            imagePath: 'assets/images/skeletal_system.png',
            keywords: ['skeleton', 'bones', 'skull', 'spine', 'femur'] 
        },
        { 
            name: 'Brain Structure', 
            page: 'brain-structure.html', 
            imagePath: 'assets/images/brain.png',
            keywords: ['brain', 'cerebrum', 'cerebellum', 'medulla'] 
        }
    ];

    // Open camera when camera button is clicked
    cameraBtn.addEventListener('click', async function() {
        try {
            // Check if MediaDevices API is supported
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                alert('Camera access is not supported in this browser. Please use a modern browser like Chrome, Firefox, or Safari.');
                return;
            }

            // Check if we're in a secure context
            if (!window.isSecureContext) {
                alert('Camera access requires a secure connection (HTTPS) or localhost. Please serve this page over HTTPS or run it on a local server.');
                return;
            }

            // Check current permission status if supported
            if (navigator.permissions && navigator.permissions.query) {
                try {
                    const permissionStatus = await navigator.permissions.query({ name: 'camera' });
                    if (permissionStatus.state === 'denied') {
                        alert('Camera permission has been denied. Please enable camera access in your browser settings and refresh the page.');
                        return;
                    }
                } catch (permError) {
                    console.log('Permission query not supported, continuing...');
                }
            }

            // Request camera access
            stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'environment', // Use back camera on mobile
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                }
            });

            cameraFeed.srcObject = stream;
            cameraModal.classList.add('active');
            captureBtn.style.display = 'inline-block';

        } catch (error) {
            console.error('Error accessing camera:', error);

            // Provide specific error messages based on error type
            let errorMessage = 'Unable to access camera. ';

            if (error.name === 'NotAllowedError') {
                errorMessage += 'Please grant camera permissions when prompted. If you denied permission previously, please refresh the page and try again.';
            } else if (error.name === 'NotFoundError') {
                errorMessage += 'No camera device found on this system.';
            } else if (error.name === 'NotReadableError') {
                errorMessage += 'Camera is already in use by another application. Please close other applications using the camera.';
            } else if (error.name === 'OverconstrainedError') {
                errorMessage += 'Camera does not meet the required constraints. Trying with basic constraints...';

                // Fallback to basic constraints
                try {
                    stream = await navigator.mediaDevices.getUserMedia({ video: true });
                    cameraFeed.srcObject = stream;
                    cameraModal.classList.add('active');
                    captureBtn.style.display = 'inline-block';
                    return;
                } catch (fallbackError) {
                    errorMessage = 'Unable to access camera with any constraints. Please check your camera settings.';
                }
            } else if (error.name === 'SecurityError') {
                errorMessage += 'Camera access is not allowed in this context. Please use HTTPS or localhost.';
            } else if (error.name === 'AbortError') {
                errorMessage += 'Camera access was interrupted. Please try again.';
            } else {
                errorMessage += 'Please check your camera settings and try again. Error: ' + error.message;
            }

            alert(errorMessage);
        }
    });

    // Capture image from camera
    captureBtn.addEventListener('click', function() {
        const context = canvas.getContext('2d');
        
        // Set canvas dimensions to match video
        canvas.width = cameraFeed.videoWidth;
        canvas.height = cameraFeed.videoHeight;
        
        // Draw current video frame to canvas
        context.drawImage(cameraFeed, 0, 0, canvas.width, canvas.height);
        
        // Get image data
        capturedImage = canvas.toDataURL('image/png');
        
        // Stop camera feed
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
        
        // Hide video feed and show canvas preview
        cameraFeed.style.display = 'none';
        canvas.style.display = 'block';
        
        // Hide all buttons during processing
        captureBtn.style.display = 'none';
        fileUploadBtn.style.display = 'none';
        
        // Automatically start scanning
        processAndMatchImage(capturedImage);
    });

    // Process and match captured/uploaded image
    async function processAndMatchImage(imageDataUrl) {
        const cameraTitle = document.querySelector('.camera-title');
        const originalTitle = cameraTitle.textContent;
        
        // Show scanning message
        cameraTitle.textContent = '🔍 Scanning for matching diagram...';
        cameraTitle.style.color = '#a78bfa';
        
        try {
            // Load the captured image
            const capturedImg = await loadImage(imageDataUrl);
            
            // Compare with all available diagrams
            const matches = [];
            
            for (const diagram of availableDiagrams) {
                try {
                    const diagramImg = await loadImage(diagram.imagePath);
                    const similarity = await compareImages(capturedImg, diagramImg);
                    
                    matches.push({
                        diagram: diagram,
                        similarity: similarity
                    });
                } catch (error) {
                    console.error(`Error loading ${diagram.name}:`, error);
                }
            }
            
            // Sort by similarity (highest first)
            matches.sort((a, b) => b.similarity - a.similarity);
            
            // Check if we have a good match (threshold: 60%)
            const bestMatch = matches[0];
            const MATCH_THRESHOLD = 0.60;
            
            if (bestMatch && bestMatch.similarity >= MATCH_THRESHOLD) {
                // Match found!
                cameraTitle.textContent = `✓ Match Found: ${bestMatch.diagram.name}`;
                cameraTitle.style.color = '#10b981'; // Green
                cameraTitle.innerHTML = `✓ Match Found: ${bestMatch.diagram.name}<br><small style="font-size: 0.8em; opacity: 0.9;">Confidence: ${Math.round(bestMatch.similarity * 100)}%</small>`;
                
                // Redirect after brief delay
                setTimeout(() => {
                    window.location.href = bestMatch.diagram.page;
                }, 1500);
            } else {
                // No match found
                showNoMatchMessage(cameraTitle, originalTitle);
            }
            
        } catch (error) {
            console.error('Error processing image:', error);
            showNoMatchMessage(cameraTitle, originalTitle);
        }
    }
    
    // Show "Nothing Matched" message
    function showNoMatchMessage(cameraTitle, originalTitle) {
        cameraTitle.textContent = '❌ Sorry, Nothing Matched';
        cameraTitle.style.color = '#ef4444'; // Red
        
        // Show additional helpful message
        setTimeout(() => {
            cameraTitle.innerHTML = '❌ Sorry, Nothing Matched<br><small style="font-size: 0.8em; opacity: 0.8;">Please try again with a clearer image of the diagram</small>';
        }, 500);
        
        // Reset after delay
        setTimeout(() => {
            resetCameraView(cameraTitle, originalTitle);
        }, 3500);
    }
    
    // Reset camera view
    function resetCameraView(cameraTitle, originalTitle) {
        cameraTitle.textContent = originalTitle;
        cameraTitle.style.color = 'white';
        
        // Reset UI
        canvas.style.display = 'none';
        cameraFeed.style.display = 'block';
        captureBtn.style.display = 'inline-block';
        fileUploadBtn.style.display = 'inline-block';
        
        // Restart camera
        restartCamera();
    }
    
    // Load image from URL
    function loadImage(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'Anonymous';
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = url;
        });
    }
    
    // Compare two images and return similarity score (0-1)
    async function compareImages(img1, img2) {
        // Create temporary canvases for comparison
        const canvas1 = document.createElement('canvas');
        const canvas2 = document.createElement('canvas');
        const ctx1 = canvas1.getContext('2d');
        const ctx2 = canvas2.getContext('2d');
        
        // Resize images to same size for comparison (smaller for performance)
        const compareSize = 200;
        canvas1.width = canvas2.width = compareSize;
        canvas1.height = canvas2.height = compareSize;
        
        // Draw images scaled down
        ctx1.drawImage(img1, 0, 0, compareSize, compareSize);
        ctx2.drawImage(img2, 0, 0, compareSize, compareSize);
        
        // Get pixel data
        const data1 = ctx1.getImageData(0, 0, compareSize, compareSize).data;
        const data2 = ctx2.getImageData(0, 0, compareSize, compareSize).data;
        
        // Calculate similarity using multiple methods
        const pixelSimilarity = calculatePixelSimilarity(data1, data2);
        const histogramSimilarity = calculateHistogramSimilarity(data1, data2);
        const edgeSimilarity = calculateEdgeSimilarity(ctx1, ctx2, compareSize);
        
        // Weighted average of different similarity measures
        const finalSimilarity = (
            pixelSimilarity * 0.3 +
            histogramSimilarity * 0.4 +
            edgeSimilarity * 0.3
        );
        
        return finalSimilarity;
    }
    
    // Calculate pixel-by-pixel similarity
    function calculatePixelSimilarity(data1, data2) {
        let diff = 0;
        const pixels = data1.length / 4;
        
        for (let i = 0; i < data1.length; i += 4) {
            const r = Math.abs(data1[i] - data2[i]);
            const g = Math.abs(data1[i + 1] - data2[i + 1]);
            const b = Math.abs(data1[i + 2] - data2[i + 2]);
            diff += (r + g + b) / 3;
        }
        
        const avgDiff = diff / pixels;
        const similarity = 1 - (avgDiff / 255);
        
        return Math.max(0, similarity);
    }
    
    // Calculate color histogram similarity
    function calculateHistogramSimilarity(data1, data2) {
        const bins = 16;
        const hist1 = createHistogram(data1, bins);
        const hist2 = createHistogram(data2, bins);
        
        // Calculate histogram intersection
        let intersection = 0;
        let total = 0;
        
        for (let i = 0; i < bins * bins * bins; i++) {
            intersection += Math.min(hist1[i], hist2[i]);
            total += Math.max(hist1[i], hist2[i]);
        }
        
        return total > 0 ? intersection / total : 0;
    }
    
    // Create color histogram
    function createHistogram(data, bins) {
        const histogram = new Array(bins * bins * bins).fill(0);
        const binSize = 256 / bins;
        
        for (let i = 0; i < data.length; i += 4) {
            const r = Math.floor(data[i] / binSize);
            const g = Math.floor(data[i + 1] / binSize);
            const b = Math.floor(data[i + 2] / binSize);
            const index = r * bins * bins + g * bins + b;
            histogram[index]++;
        }
        
        // Normalize
        const total = data.length / 4;
        for (let i = 0; i < histogram.length; i++) {
            histogram[i] /= total;
        }
        
        return histogram;
    }
    
    // Calculate edge similarity using Sobel operator
    function calculateEdgeSimilarity(ctx1, ctx2, size) {
        const edges1 = detectEdges(ctx1, size);
        const edges2 = detectEdges(ctx2, size);
        
        let matches = 0;
        const total = edges1.length;
        
        for (let i = 0; i < total; i++) {
            if (Math.abs(edges1[i] - edges2[i]) < 50) {
                matches++;
            }
        }
        
        return matches / total;
    }
    
    // Simple edge detection
    function detectEdges(ctx, size) {
        const imageData = ctx.getImageData(0, 0, size, size);
        const data = imageData.data;
        const edges = [];
        
        for (let y = 1; y < size - 1; y++) {
            for (let x = 1; x < size - 1; x++) {
                const idx = (y * size + x) * 4;
                
                // Simple Sobel-like edge detection
                const gx = (
                    -data[idx - size * 4 - 4] + data[idx - size * 4 + 4] +
                    -2 * data[idx - 4] + 2 * data[idx + 4] +
                    -data[idx + size * 4 - 4] + data[idx + size * 4 + 4]
                );
                
                const gy = (
                    -data[idx - size * 4 - 4] - 2 * data[idx - size * 4] - data[idx - size * 4 + 4] +
                    data[idx + size * 4 - 4] + 2 * data[idx + size * 4] + data[idx + size * 4 + 4]
                );
                
                edges.push(Math.sqrt(gx * gx + gy * gy));
            }
        }
        
        return edges;
    }

    // Close camera modal
    closeCameraBtn.addEventListener('click', function() {
        closeCamera();
    });

    // Handle file upload button click
    fileUploadBtn.addEventListener('click', function() {
        fileInput.click();
    });

    // Handle file selection
    fileInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(event) {
                // Display the uploaded image on canvas
                const img = new Image();
                img.onload = function() {
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const context = canvas.getContext('2d');
                    context.drawImage(img, 0, 0);
                    
                    // Save as captured image
                    capturedImage = canvas.toDataURL('image/png');
                    
                    // Stop camera if running
                    if (stream) {
                        stream.getTracks().forEach(track => track.stop());
                    }
                    
                    // Update UI
                    cameraFeed.style.display = 'none';
                    canvas.style.display = 'block';
                    captureBtn.style.display = 'none';
                    fileUploadBtn.style.display = 'none';
                    
                    // Automatically start scanning
                    processAndMatchImage(capturedImage);
                };
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
        }
        
        // Reset file input
        fileInput.value = '';
    });

    // Close modal on Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && cameraModal.classList.contains('active')) {
            closeCamera();
        }
    });

    // Function to close camera and cleanup
    function closeCamera() {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            stream = null;
        }
        
        cameraModal.classList.remove('active');
        cameraFeed.style.display = 'block';
        canvas.style.display = 'none';
        captureBtn.style.display = 'inline-block';
        fileUploadBtn.style.display = 'inline-block';
        
        // Reset title and button states
        const cameraTitle = document.querySelector('.camera-title');
        cameraTitle.textContent = '📸 Scan 2D NCERT Diagram';
        cameraTitle.style.color = 'white';
        uploadBtn.disabled = false;
        uploadBtn.innerHTML = '<i class="fas fa-upload"></i> Search';
    }

    // Restart camera feed
    async function restartCamera() {
        try {
            stream = await navigator.mediaDevices.getUserMedia({ 
                video: { 
                    facingMode: 'environment',
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                } 
            });
            cameraFeed.srcObject = stream;
        } catch (error) {
            console.error('Error restarting camera:', error);
        }
    }

});
