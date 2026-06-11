import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db, storage } from '../firebase/config';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

function ProfilePage() {
  const { currentUser } = useAuth();
  const [userData, setUserData] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    displayName: '',
    title: '',
    university: '',
    location: '',
    githubURL: '',
    photoURL: ''
  });
  const [uploadingPic, setUploadingPic] = useState(false);
  
  // Experience & Skills State
  const [experience, setExperience] = useState([]);
  const [skills, setSkills] = useState([]);
  const [isAddingExp, setIsAddingExp] = useState(false);
  const [newExp, setNewExp] = useState({ title: '', company: '', period: '', description: '' });
  const [newSkill, setNewSkill] = useState('');

  useEffect(() => {
    const fetchUserData = async () => {
      if (currentUser) {
        const docRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setUserData(data);
          setEditForm({
            displayName: data.displayName || currentUser.displayName || '',
            title: data.title || '',
            university: data.university || '',
            location: data.location || '',
            githubURL: data.githubURL || data.github || '',
            photoURL: data.photoURL || currentUser.photoURL || ''
          });
          setExperience(data.experience || []);
          setSkills(data.skills || []);
        }
      }
    };
    fetchUserData();
  }, [currentUser]);

  const handleSave = async () => {
    try {
      const docRef = doc(db, 'users', currentUser.uid);
      await updateDoc(docRef, editForm);
      setUserData((prev) => ({ ...prev, ...editForm }));
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating profile:", error);
      alert("Failed to update profile.");
    }
  };

  const handleChange = (e) => {
    setEditForm({ ...editForm, [e.target.name]: e.target.value });
  };

  const handlePicUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
      alert("Please upload an image file.");
      return;
    }

    setUploadingPic(true);
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 256;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_SIZE) {
            height *= MAX_SIZE / width;
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width *= MAX_SIZE / height;
            height = MAX_SIZE;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setEditForm((prev) => ({ ...prev, photoURL: dataUrl }));
        setUploadingPic(false);
      };
      img.onerror = () => {
        alert("Failed to process image.");
        setUploadingPic(false);
      };
      img.src = event.target.result;
    };
    reader.onerror = () => {
      alert("Failed to read file.");
      setUploadingPic(false);
    };
    reader.readAsDataURL(file);
  };

  const handleAddExp = async (e) => {
    e.preventDefault();
    try {
      const updatedExp = [...experience, newExp];
      const docRef = doc(db, 'users', currentUser.uid);
      await updateDoc(docRef, { experience: updatedExp });
      setExperience(updatedExp);
      setIsAddingExp(false);
      setNewExp({ title: '', company: '', period: '', description: '' });
    } catch (err) {
      console.error("Error adding experience:", err);
    }
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    try {
      const updatedSkills = [...skills, newSkill.trim()];
      const docRef = doc(db, 'users', currentUser.uid);
      await updateDoc(docRef, { skills: updatedSkills });
      setSkills(updatedSkills);
      setNewSkill('');
    } catch (err) {
      console.error("Error adding skill:", err);
    }
  };

  const handleRemoveSkill = async (skillToRemove) => {
    try {
      const updatedSkills = skills.filter(s => s !== skillToRemove);
      const docRef = doc(db, 'users', currentUser.uid);
      await updateDoc(docRef, { skills: updatedSkills });
      setSkills(updatedSkills);
    } catch (err) {
      console.error("Error removing skill:", err);
    }
  };

  const calculateProgress = () => {
    let completed = 0;
    const checks = { basicInfo: false, experience: false, portfolio: false, profilePic: false };

    if ((userData?.displayName || currentUser?.displayName) && userData?.location) {
      completed += 25;
      checks.basicInfo = true;
    }
    if (experience.length > 0) {
      completed += 25;
      checks.experience = true;
    }
    if (userData?.githubURL || userData?.github || userData?.portfolioURL) {
      completed += 25;
      checks.portfolio = true;
    }
    if (userData?.photoURL || currentUser?.photoURL) {
      completed += 25;
      checks.profilePic = true;
    }
    return { completed, checks };
  };

  const { completed, checks } = calculateProgress();

  return (
    <div className="flex-1 bg-background relative">
      <main className="flex-grow max-w-container-max mx-auto px-gutter py-xl w-full">
        {/* Bento-style Profile Header */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-lg mb-xl animate-fade-in-up">
          {/* Basic Info Card */}
          <div className="lg:col-span-2 bg-surface border border-outline-variant rounded-xl p-lg flex flex-col md:flex-row items-center md:items-start gap-lg relative">
            <div className="relative">
              <img alt="User Profile" className="w-32 h-32 rounded-full object-cover border-4 border-surface-container-high bg-surface-container" src={userData?.photoURL || currentUser?.photoURL || "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png"} />
              <button onClick={() => setIsEditing(true)} className="absolute bottom-0 right-0 bg-primary text-white p-base rounded-full shadow-md hover:bg-primary-container transition-colors">
                <span className="material-symbols-outlined text-[18px]">photo_camera</span>
              </button>
            </div>
            
            <div className="text-center md:text-left flex-grow">
              <h1 className="font-headline-lg text-headline-lg text-on-surface">
                {userData?.displayName || currentUser?.displayName || 'User'}
              </h1>
              <p className="font-body-lg text-body-lg text-secondary mb-xs">
                {userData?.title || 'Student'} @ {userData?.university || 'University'}
              </p>
              <div className="flex flex-wrap justify-center md:justify-start gap-sm mt-sm">
                <span className="inline-flex items-center gap-xs px-sm py-xs bg-surface-container rounded-full text-on-surface-variant font-label-sm text-label-sm">
                  <span className="material-symbols-outlined text-[16px]">location_on</span> {userData?.location || 'Location'}
                </span>
                <span className="inline-flex items-center gap-xs px-sm py-xs bg-surface-container rounded-full text-on-surface-variant font-label-sm text-label-sm">
                  <span className="material-symbols-outlined text-[16px]">mail</span> {currentUser?.email}
                </span>
                <span className="inline-flex items-center gap-xs px-sm py-xs bg-surface-container rounded-full text-on-surface-variant font-label-sm text-label-sm">
                  <span className="material-symbols-outlined text-[16px]">link</span> {userData?.githubURL || userData?.github || 'github.com'}
                </span>
              </div>
            </div>
            <button 
              onClick={() => setIsEditing(true)}
              className="absolute top-lg right-lg text-secondary hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined">edit</span>
            </button>
          </div>
          {/* Profile Strength Card */}
          <div className="bg-surface-container-high rounded-xl p-lg flex flex-col justify-between shadow-sm border border-outline-variant">
            <div>
              <div className="flex justify-between items-center mb-md">
                <h3 className="font-headline-sm text-headline-sm text-on-surface">Profile Completion</h3>
                <span className="font-headline-sm text-primary">{completed}%</span>
              </div>
              
              <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden mb-lg">
                <div className="bg-[#06b6d4] h-full transition-all duration-500" style={{ width: `${completed}%` }}></div>
              </div>

              <div className="space-y-sm">
                <div className="flex items-center gap-3">
                  <span className={`material-symbols-outlined text-[20px] ${checks.basicInfo ? 'text-[#06b6d4]' : 'text-secondary'}`}>
                    {checks.basicInfo ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                  <span className="text-sm font-medium text-on-surface">Basic Information</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`material-symbols-outlined text-[20px] ${checks.experience ? 'text-[#06b6d4]' : 'text-secondary'}`}>
                    {checks.experience ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                  <span className="text-sm font-medium text-on-surface">Experience</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`material-symbols-outlined text-[20px] ${checks.portfolio ? 'text-[#06b6d4]' : 'text-secondary'}`}>
                    {checks.portfolio ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                  <span className="text-sm font-medium text-on-surface">Link Portfolio or Github</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`material-symbols-outlined text-[20px] ${checks.profilePic ? 'text-[#06b6d4]' : 'text-secondary'}`}>
                    {checks.profilePic ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                  <span className="text-sm font-medium text-on-surface">Profile Picture</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Professional Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg">
          {/* Experience Section */}
          <div className="lg:col-span-2 bg-surface border border-outline-variant rounded-xl p-lg profile-card animate-fade-in-up delay-100">
            <div className="flex justify-between items-center mb-lg">
              <h2 className="font-headline-sm text-headline-sm flex items-center gap-sm">
                <span className="material-symbols-outlined text-primary">work</span> Experience
              </h2>
              <button onClick={() => setIsAddingExp(true)} className="text-primary hover:bg-surface-container px-sm py-xs rounded-lg transition-all font-label-md text-label-md flex items-center gap-xs">
                <span className="material-symbols-outlined text-[18px]">add</span> Add Experience
              </button>
            </div>
            
            <div className="space-y-lg">
              {experience.length === 0 && <p className="text-secondary text-sm">No experience added yet.</p>}
              {experience.map((exp, idx) => (
                <div key={idx} className="flex gap-md group">
                  <div className="w-12 h-12 bg-surface-container rounded-lg flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-secondary">corporate_fare</span>
                  </div>
                  <div className="flex-grow">
                    <div className="flex justify-between items-start">
                      <h3 className="font-label-md text-label-md text-on-surface">{exp.title}</h3>
                    </div>
                    <p className="font-body-sm text-body-sm text-secondary">{exp.company} • {exp.period}</p>
                    <p className="font-body-sm text-body-sm mt-sm text-on-surface-variant">{exp.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Skills Section */}
          <div className="bg-surface border border-outline-variant rounded-xl p-lg profile-card animate-fade-in-up delay-200">
            <div className="flex justify-between items-center mb-lg">
              <h2 className="font-headline-sm text-headline-sm flex items-center gap-sm">
                <span className="material-symbols-outlined text-tertiary">psychology</span> Skills
              </h2>
            </div>
            <div className="flex flex-wrap gap-sm mb-4">
              {skills.map((skill, idx) => (
                <span key={idx} className="px-sm py-xs bg-surface-container rounded-lg font-label-sm text-label-sm text-on-surface-variant border border-outline-variant/50 flex items-center gap-1">
                  {skill}
                  <button onClick={() => handleRemoveSkill(skill)} className="hover:text-error ml-1">&times;</button>
                </span>
              ))}
            </div>
            <form onSubmit={handleAddSkill} className="flex gap-2">
              <input 
                type="text" value={newSkill} onChange={e => setNewSkill(e.target.value)}
                placeholder="New Skill"
                className="flex-1 bg-surface-container text-on-surface border border-outline-variant rounded px-2 py-1 text-sm"
              />
              <button type="submit" className="bg-primary text-white px-2 py-1 rounded text-sm hover:opacity-90">Add</button>
            </form>
          </div>
        </div>
      </main>

      {/* Edit Profile Modal */}
      {isEditing && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-outline-variant rounded-xl p-lg w-full max-w-lg shadow-xl">
            <h2 className="text-xl font-bold mb-4 text-on-surface">Edit Profile</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-secondary">Display Name</label>
                <input 
                  type="text" name="displayName" value={editForm.displayName} onChange={handleChange}
                  className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-secondary">Title</label>
                <input 
                  type="text" name="title" value={editForm.title} onChange={handleChange} placeholder="e.g. Senior CS Student"
                  className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:border-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-secondary">University / Company</label>
                <input 
                  type="text" name="university" value={editForm.university} onChange={handleChange}
                  className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:border-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-secondary">Location</label>
                <input 
                  type="text" name="location" value={editForm.location} onChange={handleChange}
                  className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:border-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-secondary">GitHub Link</label>
                <input 
                  type="text" name="githubURL" value={editForm.githubURL} onChange={handleChange}
                  className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-secondary">Profile Picture</label>
                <div className="flex items-center gap-md">
                  {editForm.photoURL && (
                    <img src={editForm.photoURL} alt="Preview" className="w-12 h-12 rounded-full object-cover bg-surface-container" />
                  )}
                  <input 
                    type="file" accept="image/*" onChange={handlePicUpload} disabled={uploadingPic}
                    className="flex-1 bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:border-primary outline-none file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90"
                  />
                  {uploadingPic && <span className="material-symbols-outlined animate-spin text-primary">autorenew</span>}
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setIsEditing(false)} className="px-4 py-2 border border-outline-variant text-on-surface rounded hover:bg-surface-container">Cancel</button>
              <button onClick={handleSave} className="px-4 py-2 bg-primary text-white rounded hover:bg-primary-container">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Experience Modal */}
      {isAddingExp && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-outline-variant rounded-xl p-lg w-full max-w-lg shadow-xl">
            <h2 className="text-xl font-bold mb-4 text-on-surface">Add Experience</h2>
            <form onSubmit={handleAddExp} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-secondary">Job Title</label>
                <input required type="text" value={newExp.title} onChange={e => setNewExp({...newExp, title: e.target.value})}
                  className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-secondary">Company</label>
                <input required type="text" value={newExp.company} onChange={e => setNewExp({...newExp, company: e.target.value})}
                  className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-secondary">Period</label>
                <input required type="text" value={newExp.period} onChange={e => setNewExp({...newExp, period: e.target.value})} placeholder="e.g. June 2023 - Present"
                  className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-secondary">Description</label>
                <textarea required rows="3" value={newExp.description} onChange={e => setNewExp({...newExp, description: e.target.value})}
                  className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                ></textarea>
              </div>
              <div className="mt-6 flex justify-end gap-2">
                <button type="button" onClick={() => setIsAddingExp(false)} className="px-4 py-2 border border-outline-variant text-on-surface rounded hover:bg-surface-container">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary text-white rounded hover:bg-primary-container">Add</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProfilePage;
