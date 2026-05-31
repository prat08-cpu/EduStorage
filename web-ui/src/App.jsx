import { useState, useEffect } from 'react'
import { ethers } from 'ethers'
import contractData from './contractData.json'
import './index.css'

function App() {
  const [activePage, setActivePage] = useState('dashboard') // dashboard, issue, verify, search, manage, fabric
  const [account, setAccount] = useState(null)
  const [contract, setContract] = useState(null)
  const [totalRecords, setTotalRecords] = useState(0)
  const [isAuthorized, setIsAuthorized] = useState(false)
  
  // Add Record State
  const [addForm, setAddForm] = useState({
    studentId: '',
    courseName: '',
    institution: '',
    yearOfPassing: '',
    grade: '',
    documentHash: ''
  })
  const [isAdding, setIsAdding] = useState(false)
  const [addMsg, setAddMsg] = useState({ type: '', text: '' })

  // Verify Record State
  const [verifyForm, setVerifyForm] = useState({
    recordId: '',
    documentHash: ''
  })
  const [isVerifying, setIsVerifying] = useState(false)
  const [verifyResult, setVerifyResult] = useState(null)
  const [verifyMsg, setVerifyMsg] = useState({ type: '', text: '' })

  // Lookup Record State
  const [lookupId, setLookupId] = useState('')
  const [lookupResult, setLookupResult] = useState(null)
  const [isLooking, setIsLooking] = useState(false)
  const [lookupMsg, setLookupMsg] = useState({ type: '', text: '' })

  // Search by Student State
  const [searchStudentId, setSearchStudentId] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const [searchMsg, setSearchMsg] = useState({ type: '', text: '' })

  // Revoke Record State
  const [revokeId, setRevokeId] = useState('')
  const [isRevoking, setIsRevoking] = useState(false)
  const [revokeMsg, setRevokeMsg] = useState({ type: '', text: '' })

  // Update Grade State
  const [updateForm, setUpdateForm] = useState({ recordId: '', newGrade: '' })
  const [isUpdating, setIsUpdating] = useState(false)
  const [updateMsg, setUpdateMsg] = useState({ type: '', text: '' })

  // Fabric Transactions State
  const [fabricTransactions, setFabricTransactions] = useState([])
  const [fabricForm, setFabricForm] = useState({ id: '', action: '', details: '' })
  const [isFabricSubmitting, setIsFabricSubmitting] = useState(false)
  const [fabricMsg, setFabricMsg] = useState({ type: '', text: '' })

  const fetchFabricTransactions = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/transactions')
      const data = await res.json()
      setFabricTransactions(data)
    } catch (err) {
      console.error('Error fetching fabric transactions:', err)
    }
  }

  useEffect(() => {
    fetchFabricTransactions()
  }, [])

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' })
        setAccount(accounts[0])
        initContract()
      } catch (err) {
        console.error(err)
      }
    } else {
      alert("Please install MetaMask!")
    }
  }

  const initContract = async () => {
    if (!window.ethereum) return
    const provider = new ethers.BrowserProvider(window.ethereum)
    const signer = await provider.getSigner()
    const currentAddress = await signer.getAddress()
    const eduContract = new ethers.Contract(contractData.address, contractData.abi, signer)
    setContract(eduContract)
    
    try {
      const total = await eduContract.totalRecords()
      setTotalRecords(Number(total))
      
      const owner = await eduContract.owner()
      const isIssuer = await eduContract.authorizedIssuers(currentAddress)
      setIsAuthorized(currentAddress.toLowerCase() === owner.toLowerCase() || isIssuer)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length > 0) {
          setAccount(accounts[0])
          initContract()
        } else {
          setAccount(null)
          setContract(null)
        }
      })
    }
  }, [])

  const handleAddSubmit = async (e) => {
    e.preventDefault()
    if (!contract) return
    setIsAdding(true)
    setAddMsg({ type: '', text: '' })
    
    try {
      const tx = await contract.addRecord(
        addForm.studentId,
        addForm.courseName,
        addForm.institution,
        parseInt(addForm.yearOfPassing),
        addForm.grade,
        addForm.documentHash,
        { type: 0 } // Force legacy transaction (EIP-155) instead of EIP-1559 to prevent invalid sender on local nodes
      )
      setAddMsg({ type: 'success', text: 'Transaction sent! Waiting for confirmation...' })
      await tx.wait()
      setAddMsg({ type: 'success', text: 'Record added successfully!' })
      const total = await contract.totalRecords()
      setTotalRecords(Number(total))
      setAddForm({ studentId: '', courseName: '', institution: '', yearOfPassing: '', grade: '', documentHash: '' })
    } catch (err) {
      console.error(err)
      setAddMsg({ type: 'error', text: err.reason || err.message || 'Error adding record' })
    }
    setIsAdding(false)
  }

  const handleVerifySubmit = async (e) => {
    e.preventDefault()
    if (!contract) return
    setIsVerifying(true)
    setVerifyResult(null)
    setVerifyMsg({ type: '', text: '' })

    try {
      const valid = await contract.verifyRecord(
        parseInt(verifyForm.recordId),
        verifyForm.documentHash
      )
      setVerifyResult(valid)
      if (valid) {
        setVerifyMsg({ type: 'success', text: 'Record is valid and authentic!' })
      } else {
        setVerifyMsg({ type: 'error', text: 'Record verification failed. Hash does not match or record revoked.' })
      }
    } catch (err) {
      console.error(err)
      setVerifyMsg({ type: 'error', text: err.reason || 'Error verifying record (does it exist?)' })
    }
    setIsVerifying(false)
  }

  const handleHashFile = async (e, formType) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const arrayBuffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = '0x' + hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    if (formType === 'add') {
      setAddForm({...addForm, documentHash: hashHex});
    } else {
      setVerifyForm({...verifyForm, documentHash: hashHex});
    }
  }

  const handleFabricSubmit = async (e) => {
    e.preventDefault()
    setIsFabricSubmitting(true)
    setFabricMsg({ type: '', text: '' })
    try {
      const res = await fetch('http://localhost:3001/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: fabricForm.id,
          user: account || 'unknown',
          action: fabricForm.action,
          details: fabricForm.details
        })
      })
      if (!res.ok) throw new Error(await res.text())
      setFabricMsg({ type: 'success', text: 'Private transaction committed to Fabric!' })
      setFabricForm({ id: '', action: '', details: '' })
      fetchFabricTransactions()
    } catch (err) {
      console.error(err)
      setFabricMsg({ type: 'error', text: 'Error committing to Fabric: ' + err.message })
    }
    setIsFabricSubmitting(false)
  }

  const handleLookup = async (e) => {
    e.preventDefault()
    if (!contract) return
    setIsLooking(true)
    setLookupResult(null)
    setLookupMsg({ type: '', text: '' })
    try {
      const rec = await contract.getRecord(parseInt(lookupId))
      setLookupResult({
        id: Number(rec.id), studentId: rec.studentId, courseName: rec.courseName,
        institution: rec.institution, yearOfPassing: Number(rec.yearOfPassing),
        grade: rec.grade, documentHash: rec.documentHash, issuedBy: rec.issuedBy,
        issuedAt: new Date(Number(rec.issuedAt) * 1000).toLocaleString(),
        isRevoked: rec.isRevoked
      })
    } catch (err) {
      setLookupMsg({ type: 'error', text: err.reason || 'Record not found' })
    }
    setIsLooking(false)
  }

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!contract) return
    setIsSearching(true)
    setSearchResults([])
    setSearchMsg({ type: '', text: '' })
    try {
      const ids = await contract.getRecordsByStudent(searchStudentId)
      if (ids.length === 0) {
        setSearchMsg({ type: 'error', text: 'No records found for this student.' })
      } else {
        const results = []
        for (const rid of ids) {
          const rec = await contract.getRecord(Number(rid))
          results.push({
            id: Number(rec.id), courseName: rec.courseName, institution: rec.institution,
            yearOfPassing: Number(rec.yearOfPassing), grade: rec.grade, isRevoked: rec.isRevoked
          })
        }
        setSearchResults(results)
        setSearchMsg({ type: 'success', text: `Found ${results.length} record(s)` })
      }
    } catch (err) {
      setSearchMsg({ type: 'error', text: err.reason || 'Search failed' })
    }
    setIsSearching(false)
  }

  const handleRevoke = async (e) => {
    e.preventDefault()
    if (!contract) return
    setIsRevoking(true)
    setRevokeMsg({ type: '', text: '' })
    try {
      const tx = await contract.revokeRecord(parseInt(revokeId), { type: 0 })
      setRevokeMsg({ type: 'success', text: 'Revoke transaction sent...' })
      await tx.wait()
      setRevokeMsg({ type: 'success', text: `Record #${revokeId} has been revoked!` })
      setRevokeId('')
    } catch (err) {
      setRevokeMsg({ type: 'error', text: err.reason || 'Failed to revoke' })
    }
    setIsRevoking(false)
  }

  const handleUpdateGrade = async (e) => {
    e.preventDefault()
    if (!contract) return
    setIsUpdating(true)
    setUpdateMsg({ type: '', text: '' })
    try {
      const tx = await contract.updateGrade(parseInt(updateForm.recordId), updateForm.newGrade, { type: 0 })
      setUpdateMsg({ type: 'success', text: 'Update transaction sent...' })
      await tx.wait()
      setUpdateMsg({ type: 'success', text: `Grade updated for Record #${updateForm.recordId}!` })
      setUpdateForm({ recordId: '', newGrade: '' })
    } catch (err) {
      setUpdateMsg({ type: 'error', text: err.reason || 'Failed to update grade' })
    }
    setIsUpdating(false)
  }

  return (
    <>
      <div className="bg-blob blob-1"></div>
      <div className="bg-blob blob-2"></div>
      
      <div className="app-container">
        {/* Everything inside stays the same except for the top */}
      <header className="header">
        <div className="header-left">
          <div className="logo">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            EduStorage
          </div>
          {account && (
            <div className="nav-menu">
              <div className="dropdown">
                <button className="dropbtn">
                  Public Actions
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"></polyline></svg>
                </button>
                <div className="dropdown-content">
                  <button onClick={() => setActivePage('dashboard')} className={activePage === 'dashboard' ? 'active' : ''}>Dashboard</button>
                  <button onClick={() => setActivePage('verify')} className={activePage === 'verify' ? 'active' : ''}>Verify Record</button>
                  <button onClick={() => setActivePage('search')} className={activePage === 'search' ? 'active' : ''}>Search & Lookup</button>
                </div>
              </div>
              
              <div className="dropdown">
                <button className="dropbtn">
                  Admin Actions
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"></polyline></svg>
                </button>
                <div className="dropdown-content">
                  <button onClick={() => setActivePage('issue')} className={activePage === 'issue' ? 'active' : ''}>Issue New Record</button>
                  <button onClick={() => setActivePage('manage')} className={activePage === 'manage' ? 'active' : ''}>Manage Records</button>
                </div>
              </div>
              
              <div className="dropdown">
                <button className="dropbtn">
                  Fabric Network
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"></polyline></svg>
                </button>
                <div className="dropdown-content">
                  <button onClick={() => setActivePage('fabric')} className={activePage === 'fabric' ? 'active' : ''}>Internal Audit Trail</button>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="wallet-info">
          {account ? (
            <div className="wallet-address">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'text-bottom', marginRight: '6px'}}>
                <rect x="2" y="5" width="20" height="14" rx="2" ry="2"/><line x1="2" y1="10" x2="22" y2="10"/>
              </svg>
              {account.substring(0, 6)}...{account.substring(account.length - 4)}
            </div>
          ) : (
            <button className="btn btn-secondary" onClick={connectWallet}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>
              </svg>
              Connect MetaMask
            </button>
          )}
        </div>
      </header>

      {!account ? (
        <div className="welcome-screen">
          <div className="lock-icon">🔒</div>
          <h2>Welcome to EduStorage</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2.5rem', fontSize: '1.2rem', lineHeight: '1.6' }}>
            A premium, decentralized platform for issuing and verifying educational records on-chain. Experience true data sovereignty.
          </p>
          <button className="btn btn-primary" onClick={connectWallet} style={{ fontSize: '1.1rem', padding: '1rem 2.5rem' }}>
            Get Started via MetaMask
          </button>
        </div>
      ) : (
        <>
          <div className="page-container" style={{ display: "flex", flexDirection: "column", gap: "2rem", alignItems: "center" }}>
            {activePage === "issue" && (
            <div className="card" style={{ width: "100%", maxWidth: "800px" }}>
                <h2>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
                  Issue New Record
                </h2>
                {addMsg.text && (
                  <div className={`alert alert-${addMsg.type}`}>{addMsg.text}</div>
                )}
                <form onSubmit={handleAddSubmit}>
                  <div className="form-group">
                    <label>Student ID</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      required
                      placeholder="e.g. USN2023001"
                      value={addForm.studentId}
                      onChange={e => setAddForm({...addForm, studentId: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label>Course Name</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      required
                      placeholder="e.g. B.Tech Computer Science"
                      value={addForm.courseName}
                      onChange={e => setAddForm({...addForm, courseName: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label>Institution</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      required
                      placeholder="e.g. MIT Manipal"
                      value={addForm.institution}
                      onChange={e => setAddForm({...addForm, institution: e.target.value})}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label>Year</label>
                      <input 
                        type="number" 
                        className="form-control" 
                        required
                        placeholder="2024"
                        value={addForm.yearOfPassing}
                        onChange={e => setAddForm({...addForm, yearOfPassing: e.target.value})}
                      />
                    </div>
                    <div className="form-group">
                      <label>Grade/CGPA</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        required
                        placeholder="A+ or 8.9"
                        value={addForm.grade}
                        onChange={e => setAddForm({...addForm, grade: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Document Hash</label>
                    <input 
                      type="file" 
                      className="form-control" 
                      style={{ marginBottom: '0.8rem', padding: '0.5rem' }}
                      onChange={e => handleHashFile(e, 'add')}
                    />
                    <input 
                      type="text" 
                      className="form-control" 
                      required
                      placeholder="0x..."
                      value={addForm.documentHash}
                      onChange={e => setAddForm({...addForm, documentHash: e.target.value})}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={isAdding}>
                    {isAdding ? <span className="loading"></span> : 'Sign & Issue Record'}
                  </button>
                </form>
              </div>
            )}

            {activePage === "dashboard" && (
              <div className="card" style={{ width: "100%", maxWidth: "800px" }}>
                <h2>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                  Network Status
                </h2>
                <div className="stat-item">
                  <span className="stat-label">Total Records Issued</span>
                  <span className="stat-value">{totalRecords}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Contract Address</span>
                  <span className="stat-value" style={{ fontSize: '0.85rem', fontFamily: 'monospace' }}>
                    {contractData.address.substring(0, 10)}...{contractData.address.substring(34)}
                  </span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Network Status</span>
                  <span className="stat-value" style={{ color: 'var(--success-color)', background: 'rgba(6, 214, 160, 0.1)' }}>● Connected</span>
                </div>
              </div>
            )}

            {activePage === "verify" && (
              <div className="card" style={{ width: "100%", maxWidth: "800px" }}>
                <h2>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  Verify Record
                </h2>
                {verifyMsg.text && (
                  <div className={`alert alert-${verifyMsg.type}`}>{verifyMsg.text}</div>
                )}
                <form onSubmit={handleVerifySubmit}>
                  <div className="form-group">
                    <label>Record ID</label>
                    <input 
                      type="number" 
                      className="form-control" 
                      required
                      placeholder="e.g. 1"
                      value={verifyForm.recordId}
                      onChange={e => setVerifyForm({...verifyForm, recordId: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label>Original Document</label>
                    <input 
                      type="file" 
                      className="form-control" 
                      style={{ marginBottom: '0.8rem', padding: '0.5rem' }}
                      onChange={e => handleHashFile(e, 'verify')}
                    />
                    <input 
                      type="text" 
                      className="form-control" 
                      required
                      placeholder="Computed Hash"
                      value={verifyForm.documentHash}
                      onChange={e => setVerifyForm({...verifyForm, documentHash: e.target.value})}
                    />
                  </div>
                  <button type="submit" className="btn btn-secondary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={isVerifying}>
                    {isVerifying ? <span className="loading"></span> : 'Verify Authenticity'}
                  </button>
                </form>
              </div>
            )}

            {activePage === "search" && (
              <>
              <div className="card" style={{ width: "100%", maxWidth: "800px" }}>
                <h2>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                  Lookup Record
                </h2>
                {lookupMsg.text && <div className={`alert alert-${lookupMsg.type}`}>{lookupMsg.text}</div>}
                <form onSubmit={handleLookup}>
                  <div className="form-group" style={{ display: 'flex', gap: '1rem' }}>
                    <input type="number" className="form-control" required placeholder="Record ID" value={lookupId} onChange={e => setLookupId(e.target.value)} />
                    <button type="submit" className="btn btn-secondary" disabled={isLooking} style={{ whiteSpace: 'nowrap' }}>
                      {isLooking ? <span className="loading"></span> : 'Lookup'}
                    </button>
                  </div>
                </form>
                {lookupResult && (
                  <div className="result-card" style={{ marginTop: '1.5rem', background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--surface-border)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.9rem' }}>
                      <div><span style={{ color: 'var(--text-secondary)' }}>Status:</span> <span style={{ color: lookupResult.isRevoked ? 'var(--error-color)' : 'var(--success-color)' }}>{lookupResult.isRevoked ? 'Revoked' : 'Active'}</span></div>
                      <div><span style={{ color: 'var(--text-secondary)' }}>Student ID:</span> {lookupResult.studentId}</div>
                      <div><span style={{ color: 'var(--text-secondary)' }}>Course:</span> {lookupResult.courseName}</div>
                      <div><span style={{ color: 'var(--text-secondary)' }}>Institution:</span> {lookupResult.institution}</div>
                      <div><span style={{ color: 'var(--text-secondary)' }}>Year:</span> {lookupResult.yearOfPassing}</div>
                      <div><span style={{ color: 'var(--text-secondary)' }}>Grade:</span> {lookupResult.grade}</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="card" style={{ width: "100%", maxWidth: "800px", marginTop: "2rem" }}>
                <h2>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                  Search by Student
                </h2>
                {searchMsg.text && <div className={`alert alert-${searchMsg.type}`}>{searchMsg.text}</div>}
                <form onSubmit={handleSearch}>
                  <div className="form-group" style={{ display: 'flex', gap: '1rem' }}>
                    <input type="text" className="form-control" required placeholder="Student ID" value={searchStudentId} onChange={e => setSearchStudentId(e.target.value)} />
                    <button type="submit" className="btn btn-secondary" disabled={isSearching} style={{ whiteSpace: 'nowrap' }}>
                      {isSearching ? <span className="loading"></span> : 'Search'}
                    </button>
                  </div>
                </form>
                {searchResults.length > 0 && (
                  <div className="scrollable-list" style={{ marginTop: '1.5rem', maxHeight: '250px' }}>
                    {searchResults.map((rec) => (
                      <div key={rec.id} style={{ background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px', marginBottom: '0.8rem', border: '1px solid var(--surface-border)', fontSize: '0.9rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                          <strong>Record #{rec.id}</strong>
                          <span style={{ color: rec.isRevoked ? 'var(--error-color)' : 'var(--success-color)' }}>{rec.isRevoked ? 'Revoked' : 'Active'}</span>
                        </div>
                        <div>{rec.courseName} @ {rec.institution} ({rec.yearOfPassing}) - Grade: {rec.grade}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              </>
            )}

            {activePage === "manage" && (
              <>
              <div className="card" style={{ width: "100%", maxWidth: "800px" }}>
                <h2>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                  Revoke Record
                </h2>
                {revokeMsg.text && <div className={`alert alert-${revokeMsg.type}`}>{revokeMsg.text}</div>}
                <form onSubmit={handleRevoke}>
                  <div className="form-group">
                    <label>Record ID to Revoke</label>
                    <input type="number" className="form-control" required placeholder="e.g. 1" value={revokeId} onChange={e => setRevokeId(e.target.value)} />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%', background: 'linear-gradient(45deg, var(--error-color), #f03e3e)' }} disabled={isRevoking}>
                    {isRevoking ? <span className="loading"></span> : 'Revoke Record'}
                  </button>
                </form>
              </div>

              <div className="card" style={{ width: "100%", maxWidth: "800px", marginTop: "2rem" }}>
                <h2>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                  Update Grade
                </h2>
                {updateMsg.text && <div className={`alert alert-${updateMsg.type}`}>{updateMsg.text}</div>}
                <form onSubmit={handleUpdateGrade}>
                  <div className="form-group">
                    <label>Record ID</label>
                    <input type="number" className="form-control" required placeholder="e.g. 1" value={updateForm.recordId} onChange={e => setUpdateForm({...updateForm, recordId: e.target.value})} />
                  </div>
                  <div className="form-group">
                    <label>New Grade/CGPA</label>
                    <input type="text" className="form-control" required placeholder="e.g. A+" value={updateForm.newGrade} onChange={e => setUpdateForm({...updateForm, newGrade: e.target.value})} />
                  </div>
                  <button type="submit" className="btn btn-secondary" style={{ width: '100%' }} disabled={isUpdating}>
                    {isUpdating ? <span className="loading"></span> : 'Update Grade'}
                  </button>
                </form>
              </div>
              </>
            )}

            {activePage === "fabric" && (
            <div className="card fabric-area" style={{ width: "100%", maxWidth: "1000px" }}>
            <h2>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
              Internal Private Notes (Fabric)
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '1.05rem' }}>
              These records are stored on a private, permissioned Hyperledger Fabric network via the API Gateway, completely separate from the public Ethereum records.
            </p>
            <div className="grid" style={{ marginBottom: 0 }}>
              <div>
                <h3 style={{ marginBottom: '1.2rem', color: 'var(--primary-color)' }}>Log Private Action</h3>
                {fabricMsg.text && (
                  <div className={`alert alert-${fabricMsg.type}`}>{fabricMsg.text}</div>
                )}
                <form onSubmit={handleFabricSubmit}>
                  <div className="form-group">
                    <label>Tracking ID</label>
                    <input type="text" className="form-control" required value={fabricForm.id} onChange={e => setFabricForm({...fabricForm, id: e.target.value})} placeholder="Unique ID (e.g. log_123)" />
                  </div>
                  <div className="form-group">
                    <label>Action / Topic</label>
                    <input type="text" className="form-control" required value={fabricForm.action} onChange={e => setFabricForm({...fabricForm, action: e.target.value})} placeholder="e.g. Background Check" />
                  </div>
                  <div className="form-group">
                    <label>Secure Details</label>
                    <textarea className="form-control" required rows="4" value={fabricForm.details} onChange={e => setFabricForm({...fabricForm, details: e.target.value})} placeholder="Sensitive details strictly for internal auditors..."></textarea>
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={isFabricSubmitting}>
                    {isFabricSubmitting ? <span className="loading"></span> : 'Commit to Fabric'}
                  </button>
                </form>
              </div>
              <div>
                <h3 style={{ marginBottom: '1.2rem', color: 'var(--secondary-color)' }}>Audit Trail (Fabric Ledger)</h3>
                <div className="scrollable-list">
                  {fabricTransactions.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
                      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5, marginBottom: '1rem' }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                      <p>No private audit records found.</p>
                    </div>
                  ) : (
                    fabricTransactions.map((tx, idx) => (
                      <div key={idx} className="fabric-tx-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.8rem', alignItems: 'center' }}>
                          <strong style={{ fontSize: '1.1rem', color: 'white' }}>{tx.ID}</strong>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{new Date(tx.Timestamp).toLocaleString()}</span>
                        </div>
                        <div style={{ marginBottom: '0.8rem' }}><span className="badge">{tx.Action}</span></div>
                        <p style={{ fontSize: '0.95rem', margin: '0 0 0.8rem 0', color: '#e0e0e0', lineHeight: '1.5' }}>{tx.Details}</p>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                          Issuer: {tx.User.substring(0,8)}...
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
          )}
        </div>
        </>
      )}
    </div>
    
      <footer className="footer">
        <div className="footer-content">
          <div>&copy; {new Date().getFullYear()} EduStorage. All Rights Reserved.</div>
          <div>
            Powered by <span style={{ color: 'var(--primary-color)' }}>Ethereum</span> & <span style={{ color: 'var(--secondary-color)' }}>Hyperledger Fabric</span>
          </div>
        </div>
      </footer>
    </>
  )
}

export default App
