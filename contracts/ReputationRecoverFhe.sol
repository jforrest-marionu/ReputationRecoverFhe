pragma solidity ^08.24;

import { FHE, euint32, externalEuint32 } from "@fhevm/solidity/lib/FHE.sol";
import { ZamaEthereumConfig } from "@fhevm/solidity/config/ZamaConfig.sol";

contract ReputationRecoverFhe is ZamaEthereumConfig {
    
    struct RecoveryData {
        string did;                    
        euint32 encryptedReputation;   
        uint256 socialProof;          
        uint256 recoveryWeight;        
        string recoveryPath;           
        address requester;             
        uint256 timestamp;             
        uint32 decryptedReputation;    
        bool isRecovered;              
    }
    
    mapping(string => RecoveryData) public recoveryData;
    string[] public recoveryIds;
    
    event RecoveryInitiated(string indexed recoveryId, address indexed requester);
    event ReputationRecovered(string indexed recoveryId, uint32 decryptedReputation);
    
    constructor() ZamaEthereumConfig() {
    }
    
    function initiateRecovery(
        string calldata recoveryId,
        string calldata did,
        externalEuint32 encryptedReputation,
        bytes calldata inputProof,
        uint256 socialProof,
        uint256 recoveryWeight,
        string calldata recoveryPath
    ) external {
        require(bytes(recoveryData[recoveryId].did).length == 0, "Recovery already initiated");
        
        require(FHE.isInitialized(FHE.fromExternal(encryptedReputation, inputProof)), "Invalid encrypted reputation");
        
        recoveryData[recoveryId] = RecoveryData({
            did: did,
            encryptedReputation: FHE.fromExternal(encryptedReputation, inputProof),
            socialProof: socialProof,
            recoveryWeight: recoveryWeight,
            recoveryPath: recoveryPath,
            requester: msg.sender,
            timestamp: block.timestamp,
            decryptedReputation: 0,
            isRecovered: false
        });
        
        FHE.allowThis(recoveryData[recoveryId].encryptedReputation);
        FHE.makePubliclyDecryptable(recoveryData[recoveryId].encryptedReputation);
        
        recoveryIds.push(recoveryId);
        
        emit RecoveryInitiated(recoveryId, msg.sender);
    }
    
    function verifyRecovery(
        string calldata recoveryId, 
        bytes memory abiEncodedClearReputation,
        bytes memory decryptionProof
    ) external {
        require(bytes(recoveryData[recoveryId].did).length > 0, "Recovery does not exist");
        require(!recoveryData[recoveryId].isRecovered, "Reputation already recovered");
        
        bytes32[] memory cts = new bytes32[](1);
        cts[0] = FHE.toBytes32(recoveryData[recoveryId].encryptedReputation);
        
        FHE.checkSignatures(cts, abiEncodedClearReputation, decryptionProof);
        
        uint32 decodedReputation = abi.decode(abiEncodedClearReputation, (uint32));
        
        recoveryData[recoveryId].decryptedReputation = decodedReputation;
        recoveryData[recoveryId].isRecovered = true;
        
        emit ReputationRecovered(recoveryId, decodedReputation);
    }
    
    function getEncryptedReputation(string calldata recoveryId) external view returns (euint32) {
        require(bytes(recoveryData[recoveryId].did).length > 0, "Recovery does not exist");
        return recoveryData[recoveryId].encryptedReputation;
    }
    
    function getRecoveryData(string calldata recoveryId) external view returns (
        string memory did,
        uint256 socialProof,
        uint256 recoveryWeight,
        string memory recoveryPath,
        address requester,
        uint256 timestamp,
        bool isRecovered,
        uint32 decryptedReputation
    ) {
        require(bytes(recoveryData[recoveryId].did).length > 0, "Recovery does not exist");
        RecoveryData storage data = recoveryData[recoveryId];
        
        return (
            data.did,
            data.socialProof,
            data.recoveryWeight,
            data.recoveryPath,
            data.requester,
            data.timestamp,
            data.isRecovered,
            data.decryptedReputation
        );
    }
    
    function getAllRecoveryIds() external view returns (string[] memory) {
        return recoveryIds;
    }
    
    function isAvailable() public pure returns (bool) {
        return true;
    }
}