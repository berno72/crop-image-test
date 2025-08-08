import React, { useState, useRef } from 'react';
import { Upload, Download, RotateCcw, X } from 'lucide-react';

const ImageCropApp = () => {
  const [images, setImages] = useState([]);
  const [selectedImageId, setSelectedImageId] = useState(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  
  const CROP_SIZE = 200;

  const generateId = () => Date.now() + Math.random();

  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files);
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    
    imageFiles.forEach(file => {
      const fileName = file.name;
      const nameWithoutExt = fileName.substring(0, fileName.lastIndexOf('.')) || fileName;
      
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const newImage = {
            id: generateId(),
            name: nameWithoutExt,
            originalFile: file,
            imageElement: img,
            imageUrl: e.target.result,
            cropPosition: { x: 0, y: 0 },
            selectedCrop: null,
            isMouseOver: false
          };
          
          setImages(prev => {
            const updated = [...prev, newImage];
            // Se è la prima immagine, selezionala automaticamente
            if (updated.length === 1) {
              setSelectedImageId(newImage.id);
            }
            return updated;
          });
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const updateImageState = (imageId, updates) => {
    setImages(prev => prev.map(img => 
      img.id === imageId ? { ...img, ...updates } : img
    ));
  };

  const handleMouseMove = (event, imageId) => {
    const image = images.find(img => img.id === imageId);
    if (!image) return;
    
    const rect = event.currentTarget.getBoundingClientRect();
    const scaleX = image.imageElement.width / rect.width;
    const scaleY = image.imageElement.height / rect.height;
    
    let x = (event.clientX - rect.left) * scaleX;
    let y = (event.clientY - rect.top) * scaleY;
    
    x = Math.max(0, Math.min(x, image.imageElement.width - CROP_SIZE));
    y = Math.max(0, Math.min(y, image.imageElement.height - CROP_SIZE));
    
    updateImageState(imageId, { cropPosition: { x, y } });
  };

  const handleClick = (event, imageId) => {
    const image = images.find(img => img.id === imageId);
    if (!image) return;
    
    const rect = event.currentTarget.getBoundingClientRect();
    const scaleX = image.imageElement.width / rect.width;
    const scaleY = image.imageElement.height / rect.height;
    
    let x = (event.clientX - rect.left) * scaleX;
    let y = (event.clientY - rect.top) * scaleY;
    
    x = Math.max(0, Math.min(x, image.imageElement.width - CROP_SIZE));
    y = Math.max(0, Math.min(y, image.imageElement.height - CROP_SIZE));
    
    updateImageState(imageId, { 
      selectedCrop: { x: Math.round(x), y: Math.round(y) }
    });

    // Auto-switch alla prossima immagine senza crop
    setTimeout(() => {
      const currentIndex = images.findIndex(img => img.id === imageId);
      const nextImageWithoutCrop = images.find((img, index) => 
        index > currentIndex && !img.selectedCrop
      );
      
      if (nextImageWithoutCrop) {
        setSelectedImageId(nextImageWithoutCrop.id);
      } else {
        // Se non ci sono più immagini successive senza crop, cerca dall'inizio
        const firstImageWithoutCrop = images.find(img => 
          img.id !== imageId && !img.selectedCrop
        );
        if (firstImageWithoutCrop) {
          setSelectedImageId(firstImageWithoutCrop.id);
        }
      }
    }, 200); // Piccolo delay per permettere all'utente di vedere il crop selezionato
  };

  const downloadCroppedImage = (imageId) => {
    const image = images.find(img => img.id === imageId);
    if (!image || !image.selectedCrop) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    canvas.width = CROP_SIZE;
    canvas.height = CROP_SIZE;
    
    ctx.drawImage(
      image.imageElement,
      image.selectedCrop.x, image.selectedCrop.y, CROP_SIZE, CROP_SIZE,
      0, 0, CROP_SIZE, CROP_SIZE
    );
    
    const dataURL = canvas.toDataURL('image/png');
    const fileName = `${image.name}-Yarn-detail.png`;
    
    const link = document.createElement('a');
    link.href = dataURL;
    link.download = fileName;
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const removeImage = (imageId) => {
    setImages(prev => {
      const filtered = prev.filter(img => img.id !== imageId);
      // Se l'immagine rimossa era quella selezionata, seleziona la prima disponibile
      if (selectedImageId === imageId) {
        setSelectedImageId(filtered.length > 0 ? filtered[0].id : null);
      }
      return filtered;
    });
  };

  const resetAll = () => {
    setImages([]);
    setSelectedImageId(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const selectedImage = images.find(img => img.id === selectedImageId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8 text-center">
          Crop Immagini 200x200 - Multi Immagini
        </h1>
        
        {/* Upload Section */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-800">Gestione Immagini</h2>
            <div className="flex gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
              >
                <Upload size={18} />
                Aggiungi Immagini
              </button>
              {images.length > 0 && (
                <button
                  onClick={resetAll}
                  className="flex items-center gap-2 bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  <RotateCcw size={18} />
                  Reset Tutto
                </button>
              )}
            </div>
          </div>

          {/* Image Thumbnails */}
          {images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {images.map((image) => (
                <div
                  key={image.id}
                  className={`relative group cursor-pointer border-2 rounded-lg overflow-hidden ${
                    selectedImageId === image.id ? 'border-blue-500' : 'border-gray-200'
                  }`}
                  onClick={() => setSelectedImageId(image.id)}
                >
                  <img
                    src={image.imageUrl}
                    alt={image.name}
                    className="w-full h-24 object-cover"
                  />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeImage(image.id);
                    }}
                    className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X size={12} />
                  </button>
                  <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs p-1 truncate">
                    {image.name}
                  </div>
                  {image.selectedCrop && (
                    <div className="absolute top-1 left-1 bg-green-500 rounded-full p-1">
                      <Download size={12} className="text-white" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Main Crop Interface */}
        {!selectedImage ? (
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
              <div className="mx-auto mb-4 h-12 w-12 text-gray-400 flex items-center justify-center">
                <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <p className="text-lg text-gray-600 mb-4">
                Carica delle immagini per iniziare
              </p>
              <p className="text-sm text-gray-500">
                Puoi selezionare più immagini contemporaneamente
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-gray-800">
                  Crop: {selectedImage.name}
                </h2>
                {selectedImage.selectedCrop && (
                  <button
                    onClick={() => downloadCroppedImage(selectedImage.id)}
                    className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition-colors"
                  >
                    <Download size={18} />
                    Scarica Crop
                  </button>
                )}
              </div>
              
              <div className="relative inline-block">
                <img
                  src={selectedImage.imageUrl}
                  alt={selectedImage.name}
                  className="max-w-full max-h-96 object-contain cursor-crosshair"
                  onMouseMove={(e) => handleMouseMove(e, selectedImage.id)}
                  onMouseEnter={() => updateImageState(selectedImage.id, { isMouseOver: true })}
                  onMouseLeave={() => updateImageState(selectedImage.id, { isMouseOver: false })}
                  onClick={(e) => handleClick(e, selectedImage.id)}
                />
                
                {/* Overlay per il quadrato di crop */}
                {(selectedImage.isMouseOver || selectedImage.selectedCrop) && (
                  <div
                    className={`absolute border-2 pointer-events-none ${
                      selectedImage.selectedCrop 
                        ? 'border-green-500 bg-green-200' 
                        : 'border-blue-500 bg-blue-200'
                    } bg-opacity-30`}
                    style={{
                      left: `${(selectedImage.selectedCrop ? selectedImage.selectedCrop.x : selectedImage.cropPosition.x) / selectedImage.imageElement.width * 100}%`,
                      top: `${(selectedImage.selectedCrop ? selectedImage.selectedCrop.y : selectedImage.cropPosition.y) / selectedImage.imageElement.height * 100}%`,
                      width: `${CROP_SIZE / selectedImage.imageElement.width * 100}%`,
                      height: `${CROP_SIZE / selectedImage.imageElement.height * 100}%`,
                    }}
                  />
                )}
              </div>
            </div>
            
            <div className="bg-gray-50 px-6 py-4 border-t">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Dimensioni:</span>
                  <span className="ml-2 text-gray-600">
                    {selectedImage.imageElement.width} × {selectedImage.imageElement.height}px
                  </span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Posizione mouse:</span>
                  <span className="ml-2 text-gray-600">
                    {Math.round(selectedImage.cropPosition.x)}, {Math.round(selectedImage.cropPosition.y)}
                  </span>
                </div>
                {selectedImage.selectedCrop && (
                  <div>
                    <span className="font-medium text-gray-700">Crop selezionato:</span>
                    <span className="ml-2 text-green-600 font-medium">
                      {selectedImage.selectedCrop.x}, {selectedImage.selectedCrop.y}
                    </span>
                  </div>
                )}
              </div>
              
              <div className="mt-3 flex justify-between items-center">
                <p className="text-sm text-gray-500">
                  💡 Sposta il mouse sull'immagine per posizionare il quadrato di crop, poi clicca per selezionare l'area
                </p>
                <div className="text-sm text-gray-600">
                  Immagini caricate: <span className="font-medium">{images.length}</span> | 
                  Con crop: <span className="font-medium text-green-600">{images.filter(img => img.selectedCrop).length}</span>
                </div>
              </div>
            </div>
          </div>
        )}
        
        <canvas ref={canvasRef} className="hidden" />
      </div>
    </div>
  );
};

export default ImageCropApp;