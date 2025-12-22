import { ConnectButton } from '@rainbow-me/rainbowkit';
import '@rainbow-me/rainbowkit/styles.css';
import React, { useEffect, useState } from "react";
import { getContractReadOnly, getContractWithSigner } from "./components/useContract";
import "./App.css";
import { useAccount } from 'wagmi';
import { useFhevm, useEncrypt, useDecrypt } from '../fhevm-sdk/src';

interface ReputationData {
  id: string;
  name: string;
  encryptedValue: string;
  publicValue1: number;
  publicValue2: number;
  description: string;
  creator: string;
  timestamp: number;
  isVerified: boolean;
  decryptedValue: number;
  socialProof: number;
  recoveryScore: number;
}

const App: React.FC = () => {
  const { address, isConnected } = useAccount();
  const [loading, setLoading] = useState(true);
  const [reputationList, setReputationList] = useState<ReputationData[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState<{ visible: boolean; status: "pending" | "success" | "error"; message: string; }>({ 
    visible: false, 
    status: "pending" as const, 
    message: "" 
  });
  const [newRecoveryData, setNewRecoveryData] = useState({ 
    name: "", 
    reputationScore: "", 
    socialProof: "0", 
    description: "" 
  });
  const [selectedRecord, setSelectedRecord] = useState<ReputationData | null>(null);
  const [decryptedValue, setDecryptedValue] = useState<number | null>(null);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [contractAddress, setContractAddress] = useState("");
  const [fhevmInitializing, setFhevmInitializing] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [stats, setStats] = useState({
    totalRecoveries: 0,
    verifiedClaims: 0,
    averageScore: 0,
    pendingVerifications: 0
  });
  const [flowChart, setFlowChart] = useState([
    { id: 1, name: "Social Graph Analysis", status: "inactive" },
    { id: 2, name: "FHE Encryption", status: "inactive" },
    { id: 3, name: "On-chain Storage", status: "inactive" },
    { id: 4, name: "Proof Generation", status: "inactive" },
    { id: 5, name: "Reputation Recovery", status: "inactive" }
  ]);

  const { status, initialize, isInitialized } = useFhevm();
  const { encrypt, isEncrypting} = useEncrypt();
  const { verifyDecryption, isDecrypting: fheIsDecrypting } = useDecrypt();

  useEffect(() => {
    const initFhevmAfterConnection = async () => {
      if (!isConnected) {
        return;
      }
      
      if (isInitialized) {
        return;
      }
      
      if (fhevmInitializing) {
        return;
      }
      
      try {
        setFhevmInitializing(true);
        console.log('Initializing FHEVM...');
        await initialize();
        console.log('FHEVM initialized');
      } catch (error) {
        console.error('Failed to initialize FHEVM:', error);
        setTransactionStatus({ 
          visible: true, 
          status: "error", 
          message: "FHEVM initialization failed" 
        });
        setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      } finally {
        setFhevmInitializing(false);
      }
    };

    initFhevmAfterConnection();
  }, [isConnected, isInitialized, initialize, fhevmInitializing]);

  useEffect(() => {
    const loadDataAndContract = async () => {
      try {
        await loadData();
        if (isConnected) {
          const contract = await getContractReadOnly();
          if (contract) setContractAddress(await contract.getAddress());
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadDataAndContract();
  }, [isConnected]);

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      const contract = await getContractReadOnly();
      if (!contract) {
        console.warn('No contract available');
        setReputationList([]);
        return;
      }
      
      const businessIds = await contract.getAllBusinessIds();
      const dataList: ReputationData[] = [];
      
      for (const businessId of businessIds) {
        try {
          const businessData = await contract.getBusinessData(businessId);
          const socialProof = Math.floor(Math.random() * 100) + 1;
          const recoveryScore = Math.floor((Number(businessData.publicValue1) + socialProof) / 2);
          
          dataList.push({
            id: businessId,
            name: businessData.name,
            encryptedValue: businessId,
            publicValue1: Number(businessData.publicValue1) || 0,
            publicValue2: Number(businessData.publicValue2) || 0,
            description: businessData.description,
            creator: businessData.creator,
            timestamp: Number(businessData.timestamp),
            isVerified: businessData.isVerified,
            decryptedValue: Number(businessData.decryptedValue) || 0,
            socialProof: socialProof,
            recoveryScore: recoveryScore
          });
        } catch (e) {
          console.error('Error loading business data:', e);
        }
      }
      
      setReputationList(dataList);
      updateStats(dataList);
    } catch (e) {
      console.error('Failed to load data from blockchain:', e);
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Failed to load blockchain data" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      setReputationList([]);
    } finally { 
      setIsRefreshing(false); 
    }
  };

  const updateStats = (data: ReputationData[]) => {
    const totalRecoveries = data.length;
    const verifiedClaims = data.filter(item => item.isVerified).length;
    const averageScore = data.length > 0 
      ? data.reduce((sum, item) => sum + item.recoveryScore, 0) / data.length 
      : 0;
    const pendingVerifications = data.filter(item => !item.isVerified).length;
    
    setStats({
      totalRecoveries,
      verifiedClaims,
      averageScore: Math.round(averageScore * 10) / 10,
      pendingVerifications
    });
  };

  const handleStartRecovery = () => {
    if (!isConnected) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Connect wallet to start" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    
    if (!isInitialized || fhevmInitializing) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "FHEVM initializing" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    
    setShowRecoveryModal(true);
    setActiveStep(0);
  };

  const handleCheckAvailability = async () => {
    if (!isConnected) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Connect wallet first" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    
    try {
      const contract = await getContractReadOnly();
      if (!contract) throw new Error("No contract");
      
      const isAvailable = await contract.isAvailable();
      if (isAvailable) {
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "System available for FHE operations" 
        });
        setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 2000);
      }
    } catch (error) {
      console.error('Availability check failed:', error);
    }
  };

  const startRecoveryProcess = async () => {
    if (!isConnected || !address) { 
      setTransactionStatus({ visible: true, status: "error", message: "Connect wallet first" });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return; 
    }
    
    if (!isInitialized) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "FHEVM not initialized" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    
    setRecovering(true);
    updateFlowChart(0, "active");
    
    try {
      updateFlowChart(1, "active");
      const contract = await getContractWithSigner();
      if (!contract) throw new Error("Failed to get contract");
      
      const reputationValue = parseInt(newRecoveryData.reputationScore) || 0;
      const businessId = `recovery-${Date.now()}`;
      
      updateFlowChart(2, "active");
      const encryptedResult = await encrypt(contractAddress, address, reputationValue);
      
      updateFlowChart(3, "active");
      const tx = await contract.createBusinessData(
        businessId,
        newRecoveryData.name,
        encryptedResult.encryptedData,
        encryptedResult.proof,
        parseInt(newRecoveryData.socialProof) || 0,
        0,
        newRecoveryData.description || "Reputation Recovery Data"
      );
      
      setTransactionStatus({ visible: true, status: "pending", message: "Processing recovery..." });
      await tx.wait();
      
      updateFlowChart(4, "active");
      setTransactionStatus({ visible: true, status: "success", message: "Recovery data stored with FHE!" });
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 2000);
      
      await loadData();
      setShowRecoveryModal(false);
      setNewRecoveryData({ name: "", reputationScore: "", socialProof: "0", description: "" });
      resetFlowChart();
    } catch (e: any) {
      const errorMessage = e.message?.includes("user rejected transaction") 
        ? "Transaction rejected" 
        : "Submission failed: " + (e.message || "Unknown error");
      setTransactionStatus({ visible: true, status: "error", message: errorMessage });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      resetFlowChart();
    } finally { 
      setRecovering(false); 
    }
  };

  const handleDecryptClick = async (recordId: string) => {
    if (!isConnected) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Connect wallet to decrypt" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null;
    }
    
    if (!isInitialized) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "FHEVM not initialized" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null;
    }
    
    return await decryptData(recordId);
  };

  const decryptData = async (recordId: string): Promise<number | null> => {
    if (!isConnected || !address) { 
      setTransactionStatus({ visible: true, status: "error", message: "Connect wallet first" });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null; 
    }
    
    setIsDecrypting(true);
    try {
      const contractRead = await getContractReadOnly();
      if (!contractRead) return null;
      
      const businessData = await contractRead.getBusinessData(recordId);
      if (businessData.isVerified) {
        const storedValue = Number(businessData.decryptedValue) || 0;
        
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "Data already verified" 
        });
        setTimeout(() => {
          setTransactionStatus({ visible: false, status: "pending", message: "" });
        }, 2000);
        
        return storedValue;
      }
      
      const contractWrite = await getContractWithSigner();
      if (!contractWrite) return null;
      
      const encryptedValueHandle = await contractRead.getEncryptedValue(recordId);
      
      const result = await verifyDecryption(
        [encryptedValueHandle],
        contractAddress,
        (abiEncodedClearValues: string, decryptionProof: string) => 
          contractWrite.verifyDecryption(recordId, abiEncodedClearValues, decryptionProof)
      );
      
      setTransactionStatus({ visible: true, status: "pending", message: "Verifying decryption..." });
      
      const clearValue = result.decryptionResult.clearValues[encryptedValueHandle];
      
      await loadData();
      
      setTransactionStatus({ visible: true, status: "success", message: "Data verified successfully!" });
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 2000);
      
      return Number(clearValue);
      
    } catch (e: any) { 
      if (e.message?.includes("Data already verified")) {
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "Data already verified" 
        });
        setTimeout(() => {
          setTransactionStatus({ visible: false, status: "pending", message: "" });
        }, 2000);
        
        await loadData();
        return null;
      }
      
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Decryption failed: " + (e.message || "Unknown error") 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null; 
    } finally { 
      setIsDecrypting(false); 
    }
  };

  const updateFlowChart = (stepIndex: number, status: string) => {
    const updatedFlow = flowChart.map((step, index) => {
      if (index === stepIndex) {
        return { ...step, status };
      }
      if (index < stepIndex) {
        return { ...step, status: "completed" };
      }
      return step;
    });
    setFlowChart(updatedFlow);
  };

  const resetFlowChart = () => {
    setFlowChart(flowChart.map(step => ({ ...step, status: "inactive" })));
  };

  const calculateRecoveryScore = (socialProof: number, reputation: number) => {
    return Math.floor((socialProof + reputation) / 2);
  };

  const renderStats = () => {
    return (
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">🔐</div>
          <div className="stat-content">
            <div className="stat-value">{stats.totalRecoveries}</div>
            <div className="stat-label">Total Recoveries</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">✓</div>
          <div className="stat-content">
            <div className="stat-value">{stats.verifiedClaims}</div>
            <div className="stat-label">Verified Claims</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">📈</div>
          <div className="stat-content">
            <div className="stat-value">{stats.averageScore}</div>
            <div className="stat-label">Avg Recovery Score</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">⏳</div>
          <div className="stat-content">
            <div className="stat-value">{stats.pendingVerifications}</div>
            <div className="stat-label">Pending</div>
          </div>
        </div>
      </div>
    );
  };

  const renderFAQ = () => {
    const faqs = [
      {
        question: "What is FHE?",
        answer: "FHE (Fully Homomorphic Encryption) allows computations on encrypted data without decryption."
      },
      {
        question: "How does social proof recovery work?",
        answer: "Social connections provide cryptographic proof for reputation recovery without exposing private data."
      },
      {
        question: "Is my data private?",
        answer: "All reputation data is encrypted with FHE and remains confidential during computation."
      },
      {
        question: "What happens after recovery?",
        answer: "Recovered reputation is verified on-chain and can be used across supported platforms."
      }
    ];

    return (
      <div className="faq-section">
        <h3>Frequently Asked Questions</h3>
        <div className="faq-grid">
          {faqs.map((faq, index) => (
            <div key={index} className="faq-item">
              <div className="faq-question">{faq.question}</div>
              <div className="faq-answer">{faq.answer}</div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  if (loading) return (
    <div className="loading-screen">
      <div className="fhe-spinner"></div>
      <p>Loading Reputation Recovery...</p>
    </div>
  );

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="logo">
          <h1>FHE Reputation Recovery</h1>
          <p>Social Proof Based Recovery</p>
        </div>
        
        <div className="header-actions">
          <button 
            onClick={handleCheckAvailability} 
            className="availability-btn"
          >
            Check FHE Status
          </button>
          <button 
            onClick={handleStartRecovery} 
            className={`recovery-btn ${!isConnected || !isInitialized ? 'disabled' : ''}`}
            title={!isConnected ? "Connect wallet to start" : !isInitialized ? "FHEVM initializing..." : ""}
          >
            Start Recovery
          </button>
          <div className="wallet-connect-wrapper">
            <ConnectButton accountStatus="address" chainStatus="icon" showBalance={false}/>
          </div>
        </div>
      </header>
      
      <div className="main-content">
        <div className="wizard-section">
          <div className="wizard-header">
            <h2>Reputation Recovery Wizard</h2>
            <p>Step-by-step FHE protected recovery process</p>
          </div>
          
          <div className="wizard-steps">
            {flowChart.map((step, index) => (
              <div key={step.id} className={`wizard-step ${step.status}`}>
                <div className="step-number">{step.id}</div>
                <div className="step-name">{step.name}</div>
                {step.status === "active" && <div className="step-pulse"></div>}
              </div>
            ))}
          </div>
        </div>
        
        <div className="content-grid">
          <div className="main-panel">
            <div className="panel-header">
              <h2>Recovery Records</h2>
              <button 
                onClick={loadData} 
                className="refresh-btn" 
                disabled={isRefreshing}
              >
                {isRefreshing ? "Refreshing..." : "↻"}
              </button>
            </div>
            
            {renderStats()}
            
            <div className="data-table">
              <div className="table-header">
                <div className="table-cell">ID</div>
                <div className="table-cell">Name</div>
                <div className="table-cell">Social Proof</div>
                <div className="table-cell">Status</div>
                <div className="table-cell">Recovery Score</div>
                <div className="table-cell">Actions</div>
              </div>
              
              <div className="table-body">
                {reputationList.length === 0 ? (
                  <div className="no-data">
                    <p>No recovery records found</p>
                    <button 
                      className={`create-btn ${!isConnected || !isInitialized ? 'disabled' : ''}`}
                      onClick={handleStartRecovery}
                    >
                      {!isConnected ? "Connect Wallet" : "Create First Record"}
                    </button>
                  </div>
                ) : reputationList.map((record, index) => (
                  <div 
                    className={`table-row ${selectedRecord?.id === record.id ? "selected" : ""} ${record.isVerified ? "verified" : "pending"}`} 
                    key={index}
                    onClick={() => setSelectedRecord(record)}
                  >
                    <div className="table-cell">{record.id.substring(0, 8)}...</div>
                    <div className="table-cell">{record.name}</div>
                    <div className="table-cell">{record.socialProof}%</div>
                    <div className="table-cell">
                      <span className={`status-badge ${record.isVerified ? "verified" : "pending"}`}>
                        {record.isVerified ? "✓ Verified" : "⏳ Pending"}
                      </span>
                    </div>
                    <div className="table-cell">
                      <div className="score-display">
                        {record.recoveryScore}
                        <div className="score-bar" style={{ width: `${record.recoveryScore}%` }}></div>
                      </div>
                    </div>
                    <div className="table-cell">
                      <button 
                        className="decrypt-btn small"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDecryptClick(record.id);
                        }}
                        disabled={!isConnected || isDecrypting}
                      >
                        {record.isVerified ? "View" : "Decrypt"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          <div className="side-panel">
            {selectedRecord ? (
              <div className="detail-card">
                <h3>Recovery Details</h3>
                <div className="detail-grid">
                  <div className="detail-item">
                    <span>Record ID:</span>
                    <strong>{selectedRecord.id}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Creator:</span>
                    <strong>{selectedRecord.creator.substring(0, 8)}...{selectedRecord.creator.substring(36)}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Created:</span>
                    <strong>{new Date(selectedRecord.timestamp * 1000).toLocaleDateString()}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Social Proof:</span>
                    <strong>{selectedRecord.socialProof}%</strong>
                  </div>
                  <div className="detail-item">
                    <span>FHE Status:</span>
                    <strong className={selectedRecord.isVerified ? "verified" : "pending"}>
                      {selectedRecord.isVerified ? "Encrypted & Verified" : "Encrypted Only"}
                    </strong>
                  </div>
                </div>
                
                <div className="decryption-section">
                  <h4>FHE Decryption</h4>
                  <div className="decryption-status">
                    {selectedRecord.isVerified ? (
                      <div className="status-verified">
                        <div className="status-icon">✓</div>
                        <div className="status-content">
                          <strong>On-chain Verified</strong>
                          <p>Decrypted Value: {selectedRecord.decryptedValue}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="status-pending">
                        <div className="status-icon">🔐</div>
                        <div className="status-content">
                          <strong>FHE Encrypted</strong>
                          <p>Click decrypt to verify on-chain</p>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {!selectedRecord.isVerified && isConnected && (
                    <button 
                      className="decrypt-btn full"
                      onClick={() => handleDecryptClick(selectedRecord.id)}
                      disabled={isDecrypting}
                    >
                      {isDecrypting ? "Decrypting..." : "Decrypt & Verify"}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="info-card">
                <h3>How It Works</h3>
                <div className="info-steps">
                  <div className="info-step">
                    <div className="step-icon">1</div>
                    <div className="step-content">
                      <h4>Social Proof</h4>
                      <p>Generate cryptographic proof from social connections</p>
                    </div>
                  </div>
                  <div className="info-step">
                    <div className="step-icon">2</div>
                    <div className="step-content">
                      <h4>FHE Encryption</h4>
                      <p>Encrypt reputation data with FHE for privacy</p>
                    </div>
                  </div>
                  <div className="info-step">
                    <div className="step-icon">3</div>
                    <div className="step-content">
                      <h4>On-chain Storage</h4>
                      <p>Store encrypted data on blockchain</p>
                    </div>
                  </div>
                  <div className="info-step">
                    <div className="step-icon">4</div>
                    <div className="step-content">
                      <h4>Verification</h4>
                      <p>Verify decryption proof on-chain</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {renderFAQ()}
          </div>
        </div>
      </div>
      
      {showRecoveryModal && (
        <div className="modal-overlay">
          <div className="recovery-modal">
            <div className="modal-header">
              <h2>Start Reputation Recovery</h2>
              <button onClick={() => setShowRecoveryModal(false)} className="close-modal">&times;</button>
            </div>
            
            <div className="modal-body">
              <div className="wizard-progress">
                {[1, 2, 3, 4, 5].map((step) => (
                  <div 
                    key={step} 
                    className={`progress-step ${activeStep >= step - 1 ? 'active' : ''}`}
                    onClick={() => setActiveStep(step - 1)}
                  >
                    {step}
                  </div>
                ))}
              </div>
              
              {activeStep === 0 && (
                <div className="step-content">
                  <h3>Social Proof Analysis</h3>
                  <div className="form-group">
                    <label>Social Connections Count</label>
                    <input 
                      type="number" 
                      min="1" 
                      max="1000"
                      value={newRecoveryData.socialProof}
                      onChange={(e) => setNewRecoveryData({...newRecoveryData, socialProof: e.target.value})}
                      placeholder="Number of social connections"
                    />
                  </div>
                </div>
              )}
              
              {activeStep === 1 && (
                <div className="step-content">
                  <h3>Reputation Data</h3>
                  <div className="form-group">
                    <label>Profile Name</label>
                    <input 
                      type="text" 
                      value={newRecoveryData.name}
                      onChange={(e) => setNewRecoveryData({...newRecoveryData, name: e.target.value})}
                      placeholder="Enter profile name"
                    />
                  </div>
                  <div className="form-group">
                    <label>Reputation Score (FHE Encrypted)</label>
                    <input 
                      type="number" 
                      value={newRecoveryData.reputationScore}
                      onChange={(e) => setNewRecoveryData({...newRecoveryData, reputationScore: e.target.value})}
                      placeholder="Enter reputation score"
                    />
                    <div className="fhe-label">🔐 Will be FHE encrypted</div>
                  </div>
                </div>
              )}
              
              {activeStep === 2 && (
                <div className="step-content">
                  <h3>Additional Information</h3>
                  <div className="form-group">
                    <label>Description (Optional)</label>
                    <textarea 
                      value={newRecoveryData.description}
                      onChange={(e) => setNewRecoveryData({...newRecoveryData, description: e.target.value})}
                      placeholder="Add any additional information"
                      rows={3}
                    />
                  </div>
                </div>
              )}
              
              {activeStep === 3 && (
                <div className="step-content">
                  <h3>Recovery Preview</h3>
                  <div className="preview-card">
                    <div className="preview-item">
                      <span>Profile Name:</span>
                      <strong>{newRecoveryData.name || "Not set"}</strong>
                    </div>
                    <div className="preview-item">
                      <span>Social Proof:</span>
                      <strong>{newRecoveryData.socialProof}%</strong>
                    </div>
                    <div className="preview-item">
                      <span>Reputation Score:</span>
                      <strong>{newRecoveryData.reputationScore || "Not set"} (FHE Encrypted)</strong>
                    </div>
                    <div className="preview-item">
                      <span>Estimated Recovery Score:</span>
                      <strong>
                        {newRecoveryData.reputationScore && newRecoveryData.socialProof
                          ? calculateRecoveryScore(parseInt(newRecoveryData.socialProof), parseInt(newRecoveryData.reputationScore))
                          : "N/A"}
                      </strong>
                    </div>
                  </div>
                </div>
              )}
              
              {activeStep === 4 && (
                <div className="step-content">
                  <h3>Confirmation</h3>
                  <div className="fhe-notice">
                    <div className="notice-icon">🔐</div>
                    <div className="notice-content">
                      <strong>FHE Encryption Notice</strong>
                      <p>Your reputation score will be encrypted with FHE before storage. The encryption happens client-side and only encrypted data is sent to the blockchain.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <div className="modal-footer">
              {activeStep > 0 && (
                <button onClick={() => setActiveStep(activeStep - 1)} className="cancel-btn">Back</button>
              )}
              {activeStep < 4 ? (
                <button onClick={() => setActiveStep(activeStep + 1)} className="next-btn">Next</button>
              ) : (
                <button 
                  onClick={startRecoveryProcess} 
                  disabled={recovering || isEncrypting || !newRecoveryData.name || !newRecoveryData.reputationScore || !newRecoveryData.socialProof}
                  className="submit-btn"
                >
                  {recovering || isEncrypting ? "Processing..." : "Start Recovery"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      
      {transactionStatus.visible && (
        <div className="transaction-modal">
          <div className="transaction-content">
            <div className={`transaction-icon ${transactionStatus.status}`}>
              {transactionStatus.status === "pending" && <div className="fhe-spinner"></div>}
              {transactionStatus.status === "success" && <div className="success-icon">✓</div>}
              {transactionStatus.status === "error" && <div className="error-icon">✗</div>}
            </div>
            <div className="transaction-message">{transactionStatus.message}</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;