import React, { useState, useEffect } from 'react';
import { apiService } from '../../services/api';
import { UserPlus, CheckCircle2, X, Search, Users, AlertCircle, Pencil, Trash2 } from 'lucide-react';

const matchesStudentQuery = (student, query) => {
  const q = (query || '').trim().toLowerCase();
  if (!q) return true;
  return (
    String(student.studentId || '').toLowerCase().includes(q) ||
    String(student.indexNo || '').toLowerCase().includes(q) ||
    String(student.id || '').toLowerCase().includes(q) ||
    String(student.name || '').toLowerCase().includes(q)
  );
};

export const ParentManagement = () => {
  const [parents, setParents] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Add parent modal state
  const [showAddParentModal, setShowAddParentModal] = useState(false);
  const [addStudentQuery, setAddStudentQuery] = useState('');
  const [parentFormData, setParentFormData] = useState({
    name: '',
    email: '',
    phone: '',
    occupation: '',
    password: '',
    studentId: ''
  });
  const [modalError, setModalError] = useState('');

  // Edit parent modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingParent, setEditingParent] = useState(null);
  const [editFormData, setEditFormData] = useState({
    name: '',
    email: '',
    phone: '',
    occupation: '',
    password: ''
  });
  const [editModalError, setEditModalError] = useState('');

  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = async () => {
    const [pData, sData] = await Promise.all([
      apiService.getAllParents(),
      apiService.getAllStudents()
    ]);
    setParents(Array.isArray(pData) ? pData : []);
    setStudents(Array.isArray(sData) ? sData : []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const addModalMatchingStudents = addStudentQuery.trim()
    ? students.filter(s => matchesStudentQuery(s, addStudentQuery))
    : [];

  const selectedAddStudent = students.find(s => s.id === parentFormData.studentId) || null;

  const handleOpenAddModal = () => {
    setModalError('');
    setAddStudentQuery('');
    setParentFormData({
      name: '',
      email: '',
      phone: '',
      occupation: '',
      password: '',
      studentId: ''
    });
    setShowAddParentModal(true);
  };

  const handleAddParent = async (e) => {
    e.preventDefault();
    setModalError('');
    const res = await apiService.addParent(parentFormData);
    if (res && res.success === false) {
      setModalError(res.message || 'Failed to register parent.');
      return;
    }

    setShowAddParentModal(false);
    setSuccessMsg(
      selectedAddStudent
        ? `Parent registered and linked to ${selectedAddStudent.name} (${selectedAddStudent.studentId || selectedAddStudent.id})!`
        : 'Parent registered successfully!'
    );
    loadData();
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const handleOpenEditModal = (prn) => {
    setEditModalError('');
    setEditingParent(prn);
    setEditFormData({
      name: prn.name || '',
      email: prn.email || '',
      phone: prn.phone || '',
      occupation: prn.occupation || '',
      password: ''
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingParent) return;
    setEditModalError('');

    const res = await apiService.updateParent(editingParent.id, editFormData);
    if (res && res.success === false) {
      setEditModalError(res.message || 'Failed to update parent account.');
      return;
    }

    setShowEditModal(false);
    setSuccessMsg(`Parent account (${editFormData.name}) updated successfully!`);
    loadData();
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const handleDeleteParent = async (prn) => {
    if (!confirm(`Are you sure you want to delete parent "${prn.name}"?`)) return;

    const res = await apiService.deleteParent(prn.id);
    if (res && res.success === false) {
      setErrorMsg(res.message || 'Failed to delete parent account.');
      setTimeout(() => setErrorMsg(''), 4000);
      return;
    }

    setSuccessMsg(`Parent account (${prn.name}) deleted successfully.`);
    loadData();
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const resolveLinkedStudents = (prn) =>
    (prn.linkedStudentIds || [])
      .map(sId => students.find(s => s.id === sId || s.studentId === sId || s.indexNo === sId))
      .filter(Boolean);

  const hasSearch = searchTerm.trim().length > 0;

  const filteredParents = hasSearch
    ? parents.filter((prn) => {
        const q = searchTerm.trim().toLowerCase();
        const linkedStudents = resolveLinkedStudents(prn);
        const matchesLinked = linkedStudents.some(s => matchesStudentQuery(s, q)) ||
          (prn.linkedStudentIds || []).some(sId => String(sId).toLowerCase().includes(q));
        return (
          matchesLinked ||
          String(prn.name || '').toLowerCase().includes(q) ||
          String(prn.email || '').toLowerCase().includes(q)
        );
      })
    : [];

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#003153] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-[#003153] text-white shadow-xl border border-[#00223d]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-white/10 text-blue-200 border border-white/15">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                Parent Account &amp; Linkage Management
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/80 mt-0.5">
                Register parent accounts by searching Student ID and link them to student portals
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs text-[#003153] bg-white hover:bg-blue-50 shadow-md transition-all shrink-0 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Parent for Student</span>
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Parent List Table */}
      <div className="p-6 rounded-2xl bg-white border border-[#c0d9ec] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Registered Parent Accounts
            </h2>
            <div className="flex flex-wrap items-center gap-3 mt-1 text-xs font-semibold text-slate-600">
              <span>
                Registered Students: <span className="font-extrabold text-[#003153]">{students.length}</span>
              </span>
              <span className="text-slate-300">•</span>
              <span>
                Registered Parents: <span className="font-extrabold text-[#003153]">{parents.length}</span>
              </span>
            </div>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#003153] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Student ID (e.g. 0001)..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#e6f0f7]/70 border-2 border-[#003153]/35 text-slate-900 text-xs font-semibold placeholder:text-slate-500 focus:outline-none focus:bg-white focus:border-[#003153] focus:ring-4 focus:ring-[#003153]/15 shadow-xs transition-all"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors cursor-pointer"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#c0d9ec]">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-[#003153] text-white uppercase tracking-wider text-[11px] font-extrabold border-b border-[#00223d]">
              <tr>
                <th className="py-3.5 px-4">Parent Name</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">Phone</th>
                <th className="py-3.5 px-4">Job</th>
                <th className="py-3.5 px-4">Linked Student(s)</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c0d9ec]/60 bg-white">
              {!hasSearch ? (
                <tr>
                  <td colSpan="6" className="py-14 px-4 text-center bg-[#f4f8fb]/60">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-10 h-10 rounded-full bg-[#e6f0f7] text-[#003153] flex items-center justify-center border border-[#c0d9ec]">
                        <Search className="w-4 h-4" />
                      </div>
                      <p className="text-xs font-bold text-slate-700">Search Student ID to show parent</p>
                      <p className="text-[11px] text-slate-500">Enter a Student ID (e.g. 0001) in the search bar above</p>
                    </div>
                  </td>
                </tr>
              ) : filteredParents.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 px-4 text-center bg-[#f4f8fb]/60">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <Users className="w-7 h-7 text-slate-400" />
                      <p className="text-xs font-bold text-slate-700">
                        No parent account found for Student ID &ldquo;{searchTerm.trim()}&rdquo;
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredParents.map((prn) => {
                  const linkedStudents = resolveLinkedStudents(prn);
                  const initial = prn.name ? prn.name.charAt(0).toUpperCase() : 'P';

                  return (
                    <tr key={prn.id} className="hover:bg-[#e6f0f7]/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#003153] text-white flex items-center justify-center font-black text-xs shadow-xs shrink-0">
                            {initial}
                          </div>
                          <span className="font-extrabold text-slate-900 text-xs">{prn.name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium">{prn.email || 'N/A'}</td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-800">{prn.phone || 'N/A'}</td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium">{prn.occupation || 'N/A'}</td>
                      <td className="py-3.5 px-4">
                        {linkedStudents.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {linkedStudents.map((st) => (
                              <span
                                key={st.id}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#e6f0f7] text-[#003153] border border-[#b0d1e8] whitespace-nowrap"
                              >
                                {st.name} <span className="font-mono">({st.studentId || st.indexNo || st.id})</span>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
                            No Linked Child
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(prn)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#003153] bg-[#e6f0f7] hover:bg-[#d6e7f4] border border-[#b0d1e8] transition-colors cursor-pointer"
                            title="Edit Parent"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteParent(prn)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                            title="Delete Parent"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Parent Modal (with Student ID Search) */}
      {showAddParentModal && (
        <div className="fixed inset-0 z-50 bg-[#003153]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#c0d9ec] p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#e6f0f7]">
              <h3 className="text-base font-extrabold text-slate-900">Add Parent for Student</h3>
              <button
                type="button"
                onClick={() => setShowAddParentModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleAddParent} className="space-y-3.5">
              {/* Search Student by Student ID */}
              <div className="p-3.5 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] space-y-2">
                <label className="block text-xs font-bold text-[#003153]">
                  Search Student by Student ID
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={addStudentQuery}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAddStudentQuery(val);
                      const exact = students.find(
                        s =>
                          String(s.studentId || '').toLowerCase() === val.trim().toLowerCase() ||
                          String(s.indexNo || '').toLowerCase() === val.trim().toLowerCase()
                      );
                      if (exact) {
                        setParentFormData(prev => ({ ...prev, studentId: exact.id }));
                      }
                    }}
                    placeholder="Enter Student ID (e.g. 0001) or Name..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#c0d9ec] text-slate-900 text-xs focus:outline-none focus:border-[#003153] font-mono"
                  />
                </div>

                {selectedAddStudent && (
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs">
                    <div>
                      <p className="font-bold text-emerald-900">{selectedAddStudent.name}</p>
                      <p className="text-[11px] text-emerald-700">
                        ID: {selectedAddStudent.studentId || selectedAddStudent.indexNo || selectedAddStudent.id} • {selectedAddStudent.grade}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setParentFormData(prev => ({ ...prev, studentId: '' }))}
                      className="text-emerald-700 hover:text-emerald-900 p-1 cursor-pointer"
                      title="Clear selection"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {addStudentQuery.trim() && !selectedAddStudent && (
                  <div className="max-h-36 overflow-y-auto space-y-1">
                    {addModalMatchingStudents.length === 0 ? (
                      <p className="text-[11px] text-slate-500 px-1">
                        No student found matching &ldquo;{addStudentQuery}&rdquo;.
                      </p>
                    ) : (
                      addModalMatchingStudents.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            setParentFormData(prev => ({ ...prev, studentId: st.id }));
                            setAddStudentQuery(st.studentId || st.indexNo || st.name);
                          }}
                          className="w-full text-left px-3 py-2 rounded-lg bg-white hover:bg-[#e6f0f7] border border-[#c0d9ec] text-xs transition-colors flex items-center justify-between cursor-pointer"
                        >
                          <span className="font-semibold text-slate-900">{st.name}</span>
                          <span className="font-mono text-[11px] font-bold text-[#003153]">
                            {st.studentId || st.indexNo || st.id}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Parent Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={parentFormData.name}
                  onChange={(e) => setParentFormData({ ...parentFormData, name: e.target.value })}
                  placeholder="Sunil Perera"
                  className="w-full px-3 py-2 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] text-slate-900 text-xs focus:outline-none focus:border-[#003153]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Contact Phone <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  inputMode="numeric"
                  value={parentFormData.phone}
                  onChange={(e) => setParentFormData({ ...parentFormData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                  placeholder="0703332211"
                  className="w-full px-3 py-2 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] text-slate-900 text-xs focus:outline-none focus:border-[#003153]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  type="email"
                  value={parentFormData.email}
                  onChange={(e) => setParentFormData({ ...parentFormData, email: e.target.value })}
                  placeholder="parent@plms.com"
                  className="w-full px-3 py-2 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] text-slate-900 text-xs focus:outline-none focus:border-[#003153]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Job <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={parentFormData.occupation}
                    onChange={(e) => setParentFormData({ ...parentFormData, occupation: e.target.value })}
                    placeholder="Engineer / Business"
                    className="w-full px-3 py-2 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] text-slate-900 text-xs focus:outline-none focus:border-[#003153]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    value={parentFormData.password}
                    onChange={(e) => setParentFormData({ ...parentFormData, password: e.target.value })}
                    placeholder="Enter password"
                    className="w-full px-3 py-2 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] text-slate-900 text-xs focus:outline-none focus:border-[#003153]"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddParentModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#003153] hover:bg-[#00223d] cursor-pointer"
                >
                  Register Parent
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Parent Modal */}
      {showEditModal && editingParent && (
        <div className="fixed inset-0 z-50 bg-[#003153]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#c0d9ec] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e6f0f7] pb-3">
              <div className="flex items-center gap-2 text-[#003153]">
                <Pencil className="w-4 h-4" />
                <h3 className="text-base font-extrabold text-slate-900">Edit Parent Account</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editModalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{editModalError}</span>
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Parent Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] text-slate-900 text-xs focus:outline-none focus:border-[#003153]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Contact Phone <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  inputMode="numeric"
                  value={editFormData.phone}
                  onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                  placeholder="0703332211"
                  className="w-full px-3 py-2 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] text-slate-900 text-xs focus:outline-none focus:border-[#003153]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  type="email"
                  value={editFormData.email}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                  placeholder="parent@plms.com"
                  className="w-full px-3 py-2 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] text-slate-900 text-xs focus:outline-none focus:border-[#003153]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Job <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={editFormData.occupation}
                    onChange={(e) => setEditFormData({ ...editFormData, occupation: e.target.value })}
                    placeholder="Engineer / Business"
                    className="w-full px-3 py-2 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] text-slate-900 text-xs focus:outline-none focus:border-[#003153]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    New Password <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="password"
                    value={editFormData.password}
                    onChange={(e) => setEditFormData({ ...editFormData, password: e.target.value })}
                    placeholder="Leave blank to keep"
                    className="w-full px-3 py-2 rounded-xl bg-[#f4f8fb] border border-[#c0d9ec] text-slate-900 text-xs focus:outline-none focus:border-[#003153]"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#003153] hover:bg-[#00223d] shadow-md cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ParentManagement;
