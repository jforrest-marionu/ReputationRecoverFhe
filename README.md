# Private On-chain Reputation Recovery via Social Proof

This project empowers users to recover their lost reputation on blockchain networks through securely managed social proofs, leveraging **Zama's Fully Homomorphic Encryption (FHE) technology**. With an innovative approach to digital identity management, it facilitates the transfer and restoration of reputation using encrypted social relationship chains.

## The Challenge

In the evolving landscape of decentralized identities (DIDs) and social interactions on blockchain, losing account access or facing reputation damage can be devastating. Users often find themselves unable to prove their trustworthiness or credibility, leading to a lack of opportunities and trust from others in the community. Traditional recovery methods are often cumbersome, lacking privacy, and fail to preserve the user's reputation during the restoration process.

## How FHE Addresses the Problem

FHE provides a groundbreaking solution by allowing computations to be performed on encrypted data without needing to decrypt it. Utilizing Zama's open-source libraries, such as **Concrete** and **TFHE-rs**, this project ensures that all operations related to reputation recovery are conducted in a fully confidential manner. By encrypting the entire process, users can restore their reputation without exposing their sensitive social data to potential breaches or misuse.

## Core Functionalities

- **Social Graph FHE Proofs:** Users can validate their reputation through encrypted proofs derived from their social connections, ensuring privacy and security.
- **Secure Reputation Weight Migration:** Transition reputation weights securely to a new account or identity without risk of data tampering or loss.
- **Privacy Restoration Process Monitoring:** Users can effectively monitor the restoration process to ensure integrity and transparency.
- **Automated Credit Auditing:** An automated system checks and verifies the credibility of the reputation restoration, making the entire process seamless and trustworthy.

## Tech Stack 🛠️

- **Zama SDKs:** Utilizing Zama's FHE libraries (Concrete, TFHE-rs) for secure computations.
- **Ethereum Smart Contracts:** Built with Solidity for decentralized applications.
- **Node.js:** For server-side operations and interfacing with the blockchain.
- **Hardhat:** A development environment for Ethereum software, facilitating testing and deployment.

## Directory Structure 📁plaintext
ReputationRecoverFhe/
│
├── contracts/
│   └── ReputationRecoverFhe.sol
├── scripts/
│   └── deploy.js
├── test/
│   └── ReputationRecoverFhe.test.js
├── package.json
└── README.md

## Installation Guide 🚀

To set up the project, ensure you have the following dependencies installed:

1. **Node.js**: Make sure you have Node.js version 14.x or later installed.
2. **Hardhat**: Initialize Hardhat in your project.

After ensuring the dependencies are set up, follow these steps to install the required libraries:

1. Navigate to the project folder using your terminal.
2. Run the command:bash
   npm install

This command will install all necessary packages, including Zama's FHE libraries, ensuring your environment is ready for development and testing.

## Build & Run Instructions 🏗️

After completing the installation, you can compile, test, and deploy the smart contract using the following commands:

1. **Compile the Contracts**:bash
   npx hardhat compile

2. **Run Tests**:bash
   npx hardhat test

3. **Deploy the Contracts**:bash
   npx hardhat run scripts/deploy.js --network <your_network>

Replace `<your_network>` with the name of the network you intend to deploy to (such as Rinkeby, Mainnet, etc.).

## Example Code Snippet 📜

Here’s a simple code snippet that showcases how a user can initiate a reputation recovery process:solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "./ReputationRecoverFhe.sol";

contract ReputationManager {
    ReputationRecoverFhe private recoveryContract;

    constructor(address _recoveryContractAddress) {
        recoveryContract = ReputationRecoverFhe(_recoveryContractAddress);
    }

    function recoverReputation(string memory encryptedSignatures) public {
        bool success = recoveryContract.restoreReputation(msg.sender, encryptedSignatures);
        require(success, "Reputation recovery failed.");
    }
}
This example illustrates how users can interact with the `ReputationRecoverFhe` contract to initiate their reputation recovery process by providing encrypted signatures derived from their social interactions.

## Acknowledgements 🙏

This project is made possible by the pioneering work of the Zama team, whose commitment to open-source tools and innovations in Fully Homomorphic Encryption enables the creation of advanced confidential blockchain applications. Their technology makes it feasible for users to engage with decentralized systems securely and privately.