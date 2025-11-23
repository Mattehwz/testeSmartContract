// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Voting {
    struct Proposal {
        string description;
        uint256 voteCount;
        bool active;
    }

    Proposal[] public proposals;
    mapping(address => bool) public hasVoted;      
    mapping(uint256 => mapping(address => bool)) public hasVotedOnProposal; // opcional, se quiser por proposta

    event ProposalCreated(uint256 proposalId, string description);
    event Voted(address indexed voter, uint256 proposalId);
    event ProposalEnded(uint256 proposalId);

    constructor() {
        // Cria uma proposta padrão para os testes de benchmark (opcional)
        createProposal("Proposta de Benchmark Eleicao Teste");
    }

    function createProposal(string memory _description) public {
        proposals.push(Proposal({
            description: _description,
            voteCount: 0,
            active: true
        }));
        emit ProposalCreated(proposals.length - 1, _description);
    }

    /// @notice Função principal de voto - 1 voto por endereço na proposta escolhida
    function vote(uint256 _proposalId) external {
        require(_proposalId < proposals.length, "Proposta nao existe");
        require(proposals[_proposalId].active, "Votacao encerrada");
        require(!hasVoted[msg.sender], "Voce ja votou em qualquer proposta"); // 1 voto por pessoa no sistema todo

        hasVoted[msg.sender] = true;
        proposals[_proposalId].voteCount++;

        emit Voted(msg.sender, _proposalId);
    }

    /// @notice Versão alternativa: permite 1 voto por proposta 
    // function votePerProposal(uint256 _proposalId) external {
    //     require(_proposalId < proposals.length, "Proposta nao existe");
    //     require(proposals[_proposalId].active, "Votacao encerrada");
    //     require(!hasVotedOnProposal[_proposalId][msg.sender], "Ja votou nesta proposta");
    //     hasVotedOnProposal[_proposalId][msg.sender] = true;
    //     proposals[_proposalId].voteCount++;
    //     emit Voted(msg.sender, _proposalId);
    // }

    function endProposal(uint256 _proposalId) external {
        require(_proposalId < proposals.length, "Proposta nao existe");
        proposals[_proposalId].active = false;
        emit ProposalEnded(_proposalId);
    }

    // Funções de leitura
    function getProposal(uint256 _proposalId) external view returns (Proposal memory) {
        require(_proposalId < proposals.length, "Proposta nao existe");
        return proposals[_proposalId];
    }

    function proposalsCount() external view returns (uint256) {
        return proposals.length;
    }

    function totalVotesOnProposal(uint256 _proposalId) external view returns (uint256) {
        require(_proposalId < proposals.length, "Proposta nao existe");
        return proposals[_proposalId].voteCount;
    }
}