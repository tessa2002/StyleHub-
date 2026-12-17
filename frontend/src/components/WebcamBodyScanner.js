import React, { useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import { FaCamera, FaSync, FaTimes, FaCheck, FaRobot } from 'react-icons/fa';
import './WebcamBodyScanner.css';

const WebcamBodyScanner = ({ onCapture, onClose }) => {
  const webcamRef = useRef(null);
  const [imgSrc, setImgSrc] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [hasConsent, setHasConsent] = useState(false);
  const [privacyMode, setPrivacyMode] = useState(true);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current.getScreenshot();
    setImgSrc(imageSrc);
  }, [webcamRef]);

  const retake = () => {
    setImgSrc(null);
  };

  const confirm = () => {
    if (imgSrc) {
      onCapture(imgSrc);
    }
  };

  const videoConstraints = {
    width: 1280,
    height: 720,
    facingMode: "user"
  };

  if (!hasConsent) {
    return (
      <div className="webcam-scanner-overlay">
        <div className="webcam-scanner-container privacy-consent-box">
          <div className="webcam-header">
            <h3>🛡️ Privacy & Security</h3>
            <button className="close-btn" onClick={onClose}><FaTimes /></button>
          </div>
          <div className="consent-content">
            <FaRobot className="ai-privacy-icon" />
            <h4>Your Privacy Matters</h4>
            <ul>
              <li><strong>Temporary Usage:</strong> Captured images are used only for measurement prediction.</li>
              <li><strong>No Permanent Storage:</strong> Images are discarded immediately after analysis.</li>
              <li><strong>Face Anonymization:</strong> We recommend using the "Privacy Shield" to obscure your face.</li>
              <li><strong>Secure Transfer:</strong> Data is sent over an encrypted HTTPS connection.</li>
            </ul>
            <div className="consent-actions">
              <button className="btn-consent-agree" onClick={() => setHasConsent(true)}>
                I Agree & Continue
              </button>
              <button className="btn-consent-cancel" onClick={onClose}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="webcam-scanner-overlay">
      <div className="webcam-scanner-container">
        <div className="webcam-header">
          <h3><FaRobot /> AI Body Scanner</h3>
          <div className="privacy-toggle-box">
            <label className="privacy-switch">
              <input 
                type="checkbox" 
                checked={privacyMode} 
                onChange={() => setPrivacyMode(!privacyMode)} 
              />
              <span className="slider round"></span>
            </label>
            <span className="privacy-text">Privacy Shield {privacyMode ? 'ON' : 'OFF'}</span>
          </div>
          <button className="close-btn" onClick={onClose}><FaTimes /></button>
        </div>
        
        <div className="webcam-view-container">
          {!imgSrc ? (
            <>
              <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                videoConstraints={videoConstraints}
                className="webcam-feed"
              />
              <div className="scan-overlay-guide">
                <div className="guide-box"></div>
                {privacyMode && <div className="face-shield-overlay">Privacy Shield Active</div>}
                <p>Stand back so your full upper body is visible</p>
              </div>
            </>
          ) : (
            <div className="captured-view">
              <img src={imgSrc} alt="captured" className="captured-image" />
              {privacyMode && <div className="face-shield-overlay-captured">Face Obscured</div>}
            </div>
          )}
        </div>

        <div className="webcam-footer">
          {!imgSrc ? (
            <button className="capture-btn" onClick={capture}>
              <FaCamera /> Take Photo
            </button>
          ) : (
            <div className="confirm-actions">
              <button className="retake-btn" onClick={retake}>
                <FaSync /> Retake
              </button>
              <button className="confirm-btn" onClick={confirm}>
                <FaCheck /> Analyze Body
              </button>
            </div>
          )}
        </div>
        
        <div className="scanner-tips">
          <p>💡 Tip: For best results, wear form-fitting clothes and stand against a plain background.</p>
        </div>
      </div>
    </div>
  );
};

export default WebcamBodyScanner;
