import { collection, addDoc, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';

export const seedJobs = async () => {
  const jobsRef = collection(db, 'jobs');
  const snapshot = await getDocs(jobsRef);
  if (!snapshot.empty) {
    console.log("Jobs already seeded");
    return;
  }
  
  const jobs = [
    { 
      title: "Senior UX Designer", 
      company: "Alphabet Inc.", 
      location: "Mountain View, CA", 
      type: "Full-time", 
      salary: "$160k - $220k",
      description: "Leading design systems and user research for the next generation of cloud productivity tools. We are looking for someone with extensive experience in creating user-centered designs and leading complex product initiatives.", 
      tags: ["UX", "Design Systems", "Figma"], 
      logoUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuB3FJDm0A7Q38EpjewuirU8lbRqBGK0vNlgIQJgfrETCSWOT6-pMZ85-qHIGoxxkU6G0yOPZfv0_DUhT5IF7J4eMqMNpFArEJQTLBc5iZk7jK14RZDB2cKMn97OAbrQdk2GipRWo0w0Qmcl4TiWW0uzaI_5RNq9gvkyo5MoUSZrk8JzndRBzgSuPx8cP9LPqV5yTew-AjSOFIZJ8N29pDmtyz-q-DZYyaGFEm27Va10COu1iV1akxxpNPiCRCoxAXHWX9X6sTPxe8I",
      createdAt: new Date() 
    },
    { 
      title: "Backend Engineer", 
      company: "Stripe", 
      location: "Remote", 
      type: "Full-time", 
      salary: "$145k - $190k",
      description: "Scale the global payment infrastructure handling millions of transactions every second with high availability. Ideal candidates will have strong experience in distributed systems and Node.js.", 
      tags: ["Node.js", "Backend", "Distributed Systems"], 
      logoUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuAtCW5jzOpI5jHh7z14ghwr_99sanOcXuxB775Ea_5fSgyETeksVqMTGMjhykpo2tSJYPCHxnb0sHYsgz88E1ylZeJidhcppThGp9D7DrZMdDknckt5iOORpDQd11EZz-w0rT1eV4VPj-8f2HrlG022tZDk-UyjQfQtH86REPWbT6VDE9D6viE71uHZJucQbLHnz_01H_Dg1As847CD5uBqossW6vqWuAgppQPp1VvMixt5XIfZebR_t8ffg-yXWjAQpzRt9anersk",
      createdAt: new Date() 
    },
    { 
      title: "Product Manager", 
      company: "Airbnb", 
      location: "San Francisco, CA", 
      type: "Full-time", 
      salary: "$130k - $175k",
      description: "Define the roadmap for community-driven features that enable millions to belong anywhere in the world. Requires a track record of driving cross-functional product execution.", 
      tags: ["Product Management", "Strategy", "Agile"], 
      logoUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuBZme8EXBb_E61dEs9CjvQmTNvI-LO5-asYw-SKSd0EAmiITibX2Oe_JXkwmbA_jWYE9ow19OKVH6NHZh2jh7qUMEK8eZ5w6RP572BPBZS1Y07pcKM30Fyu_KeqwCKTl9qeecHfDEEvKlR5hrRKs1GWHe3fhBkEf7MbW9LA_qJzSnTOpU9nh9NYth3YvqNLBg6HDkpafFxR8HnMEfelni8AT82s1wWhvoVf_-2zoZl9yC7jdaIO_4mNEU6gRT6YaZHXrsoElTtT-h0",
      createdAt: new Date() 
    },
    { 
      title: "Growth Marketing Lead", 
      company: "Figma", 
      location: "New York, NY", 
      type: "Contract", 
      salary: "$120k - $160k",
      description: "Develop data-driven marketing strategies to expand Figma's footprint in enterprise organizations globally. Strong analytical skills and enterprise marketing experience required.", 
      tags: ["Marketing", "Growth", "Data Analysis"], 
      logoUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuBuPsk-4A3aXVYYzfLnq5p7bYBApXB5F2Gn6t15Axi-NejmhJdhjNYDJMVoSR1cpqY-IpnMau1AGf5n8vTO5C0RL_ywKglRmKL7q-bblgg00g_4-ZTcJaAzpwQ5O3XBugLFtpkZwhX_ZCQylyF2Qpoc2DbEL_HYVHFhFbqVgGVXQXIZVmDEM0gM_9cYJCvLitkXbh5Jdd-xudc39Ckr_6R2kFEPY6OipbSXDAr-RfMe6M5Lf1KSFPRZwTDWV1fA5vkWxAkyUP7Y1Vw",
      createdAt: new Date() 
    }
  ];

  for (const job of jobs) {
    await addDoc(jobsRef, job);
  }
  console.log("Seeded jobs successfully");
}
