// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title EduRecords
 * @author EduStorage Project (chainId: 12345)
 * @notice Stores, manages, and verifies educational records on a private Clique PoA chain.
 *
 * Roles:
 *   owner  – deployer (Node 1 signer: 0x9fd82f9006d351f753c835a2c2b2a32b9b69d883)
 *   authorized issuers – can add/revoke records
 *   anyone – can verify a record hash
 *
 * Design decisions:
 *   - Records are identified by a uint256 recordId (auto-incrementing).
 *   - A keccak256 hash of the full record is stored on-chain for tamper detection.
 *   - Sensitive details (name, grades) are stored off-chain; only the hash is on-chain.
 *   - Records can be revoked (soft-delete) but never hard-deleted.
 *   - Events emitted for every state-changing action (useful for Node.js listeners).
 */
contract EduRecords {

    // ─── Data Structures ───────────────────────────────────────────────────────

    struct Record {
        uint256 id;
        string  studentId;      // e.g., "USN2023001"
        string  courseName;     // e.g., "B.Tech Computer Science"
        string  institution;    // e.g., "MIT Manipal"
        uint16  yearOfPassing;  // e.g., 2024
        string  grade;          // e.g., "A+" or "8.9 CGPA"
        bytes32 documentHash;   // keccak256 of the original document
        address issuedBy;       // issuer's Ethereum address
        uint256 issuedAt;       // block.timestamp
        bool    isRevoked;
    }

    // ─── State Variables ────────────────────────────────────────────────────────

    address public owner;
    uint256 private _recordCounter;

    mapping(uint256 => Record)  private _records;
    mapping(address => bool)    public  authorizedIssuers;

    // Quick lookup: studentId → array of recordIds
    mapping(string => uint256[]) private _studentRecords;

    // Prevent duplicate document hashes
    mapping(bytes32 => bool) private _hashExists;

    // ─── Events ─────────────────────────────────────────────────────────────────

    event IssuerAuthorized(address indexed issuer);
    event IssuerRevoked(address indexed issuer);
    event RecordAdded(
        uint256 indexed recordId,
        string  indexed studentId,
        address indexed issuedBy,
        bytes32 documentHash
    );
    event RecordRevoked(uint256 indexed recordId, address indexed revokedBy);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event RecordGradeUpdated(uint256 indexed recordId, string oldGrade, string newGrade);

    // ─── Modifiers ───────────────────────────────────────────────────────────────

    modifier onlyOwner() {
        require(msg.sender == owner, "EduRecords: caller is not the owner");
        _;
    }

    modifier onlyAuthorized() {
        require(
            msg.sender == owner || authorizedIssuers[msg.sender],
            "EduRecords: caller is not authorized"
        );
        _;
    }

    modifier recordExists(uint256 recordId) {
        require(recordId > 0 && recordId <= _recordCounter, "EduRecords: record does not exist");
        _;
    }

    // ─── Constructor ─────────────────────────────────────────────────────────────

    constructor() {
        owner = msg.sender;
        // Auto-authorize the deployer as an issuer
        authorizedIssuers[msg.sender] = true;
        emit IssuerAuthorized(msg.sender);
    }

    // ─── Access Control ──────────────────────────────────────────────────────────

    /**
     * @notice Grant issuer rights to an address.
     * @param issuer Address to authorize.
     */
    function authorizeIssuer(address issuer) external onlyOwner {
        require(issuer != address(0), "EduRecords: zero address");
        authorizedIssuers[issuer] = true;
        emit IssuerAuthorized(issuer);
    }

    /**
     * @notice Revoke issuer rights from an address.
     * @param issuer Address to revoke.
     */
    function revokeIssuer(address issuer) external onlyOwner {
        require(issuer != owner, "EduRecords: cannot revoke owner");
        authorizedIssuers[issuer] = false;
        emit IssuerRevoked(issuer);
    }

    /**
     * @notice Transfer contract ownership.
     * @param newOwner New owner address.
     */
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "EduRecords: zero address");
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
        authorizedIssuers[newOwner] = true;
    }

    // ─── Record Management ───────────────────────────────────────────────────────

    /**
     * @notice Add a new educational record.
     * @param studentId     Unique student identifier string.
     * @param courseName    Name of the degree/course.
     * @param institution   Name of the issuing institution.
     * @param yearOfPassing Year the student completed the course.
     * @param grade         Grade/CGPA string.
     * @param documentHash  keccak256 hash of the original certificate document.
     * @return recordId     The ID assigned to the new record.
     */
    function addRecord(
        string  calldata studentId,
        string  calldata courseName,
        string  calldata institution,
        uint16           yearOfPassing,
        string  calldata grade,
        bytes32          documentHash
    ) external onlyAuthorized returns (uint256 recordId) {
        require(bytes(studentId).length   > 0, "EduRecords: empty studentId");
        require(bytes(courseName).length  > 0, "EduRecords: empty courseName");
        require(bytes(institution).length > 0, "EduRecords: empty institution");
        require(yearOfPassing > 1900 && yearOfPassing <= 2100, "EduRecords: invalid year");
        require(documentHash != bytes32(0),   "EduRecords: zero hash");
        require(!_hashExists[documentHash],   "EduRecords: duplicate document hash");

        _recordCounter++;
        recordId = _recordCounter;

        _records[recordId] = Record({
            id:           recordId,
            studentId:    studentId,
            courseName:   courseName,
            institution:  institution,
            yearOfPassing: yearOfPassing,
            grade:        grade,
            documentHash: documentHash,
            issuedBy:     msg.sender,
            issuedAt:     block.timestamp,
            isRevoked:    false
        });

        _studentRecords[studentId].push(recordId);
        _hashExists[documentHash] = true;

        emit RecordAdded(recordId, studentId, msg.sender, documentHash);
    }

    /**
     * @notice Revoke an existing record (soft-delete).
     * @param recordId The ID of the record to revoke.
     */
    function revokeRecord(uint256 recordId)
        external
        onlyAuthorized
        recordExists(recordId)
    {
        Record storage rec = _records[recordId];
        require(!rec.isRevoked, "EduRecords: already revoked");
        // Only the issuer or owner can revoke
        require(
            msg.sender == owner || msg.sender == rec.issuedBy,
            "EduRecords: not authorized to revoke this record"
        );
        rec.isRevoked = true;
        emit RecordRevoked(recordId, msg.sender);
    }

    // ─── Read Functions ──────────────────────────────────────────────────────────

    /**
     * @notice Retrieve a full record by ID.
     * @param recordId The record to fetch.
     */
    function getRecord(uint256 recordId)
        external
        view
        recordExists(recordId)
        returns (Record memory)
    {
        return _records[recordId];
    }

    /**
     * @notice Get all record IDs belonging to a student.
     * @param studentId The student's identifier string.
     */
    function getRecordsByStudent(string calldata studentId)
        external
        view
        returns (uint256[] memory)
    {
        return _studentRecords[studentId];
    }

    /**
     * @notice Verify whether a document hash matches a stored, non-revoked record.
     * @param recordId     The record to verify against.
     * @param documentHash The hash to check.
     * @return valid       True if hash matches and record is not revoked.
     */
    function verifyRecord(uint256 recordId, bytes32 documentHash)
        external
        view
        recordExists(recordId)
        returns (bool valid)
    {
        Record storage rec = _records[recordId];
        return (!rec.isRevoked && rec.documentHash == documentHash);
    }

    /**
     * @notice Check whether a document hash already exists in any record.
     * @param documentHash Hash to check.
     */
    function hashExists(bytes32 documentHash) external view returns (bool) {
        return _hashExists[documentHash];
    }

    /**
     * @notice Total number of records ever created (including revoked).
     */
    function totalRecords() external view returns (uint256) {
        return _recordCounter;
    }

    // ─── New Functions ──────────────────────────────────────────────────────────

    /**
     * @notice Update the grade/CGPA of an existing, non-revoked record.
     * @param recordId The record to update.
     * @param newGrade The new grade string.
     */
    function updateGrade(uint256 recordId, string calldata newGrade)
        external
        onlyAuthorized
        recordExists(recordId)
    {
        Record storage rec = _records[recordId];
        require(!rec.isRevoked, "EduRecords: cannot update revoked record");
        require(bytes(newGrade).length > 0, "EduRecords: empty grade");
        string memory oldGrade = rec.grade;
        rec.grade = newGrade;
        emit RecordGradeUpdated(recordId, oldGrade, newGrade);
    }

    /**
     * @notice Get the number of records belonging to a student.
     * @param studentId The student's identifier string.
     * @return count Number of records.
     */
    function getRecordCount(string calldata studentId)
        external
        view
        returns (uint256 count)
    {
        return _studentRecords[studentId].length;
    }

    /**
     * @notice Get full details of multiple records (paginated).
     * @param startId First record ID to fetch (inclusive, 1-based).
     * @param endId   Last record ID to fetch (inclusive).
     * @return records Array of Record structs.
     */
    function getAllRecordDetails(uint256 startId, uint256 endId)
        external
        view
        returns (Record[] memory records)
    {
        require(startId > 0, "EduRecords: startId must be > 0");
        if (endId > _recordCounter) {
            endId = _recordCounter;
        }
        require(startId <= endId, "EduRecords: invalid range");

        records = new Record[](endId - startId + 1);
        for (uint256 i = startId; i <= endId; i++) {
            records[i - startId] = _records[i];
        }
    }

    /**
     * @notice Get aggregate contract statistics in a single call.
     * @return total      Total number of records.
     * @return ownerAddr  The current owner address.
     */
    function getContractStats()
        external
        view
        returns (uint256 total, address ownerAddr)
    {
        return (_recordCounter, owner);
    }
}
