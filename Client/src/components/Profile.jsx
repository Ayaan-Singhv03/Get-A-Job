import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Mail, Phone, FileText, Pencil, Sprout, Check } from 'lucide-react';
import { apiUrl } from '@/services/api';
import Navbar from './shared/Navbar';
import Footer from './shared/Footer';
import AppliedJobTable from './AppliedJobTable';
import UpdateProfileDialog from './UpdateProfileDialog';
import PageHeading from './design/PageHeading';
import { Button } from './ui/button';
export default function Profile() {
  const user = useSelector((state) => state.auth.user);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Navbar />
      <main className="site-container profile-page">
        <PageHeading
          eyebrow="YOUR PERSONAL CORNER"
          title="A little more you."
          description="Your story, your skills, and everything that comes next."
          action={
            <Button variant="outline" onClick={() => setOpen(true)}>
              <Pencil size={16} />
              Edit profile
            </Button>
          }
        />
        <div className="profile-layout">
          <aside>
            <section className="surface profile-card">
              <div className="profile-cover">
                <span aria-hidden="true">✳</span>
              </div>
              <div className="profile-card-body">
                <span className="profile-avatar">
                  {user.profile.profilePhoto ? (
                    <img src={user.profile.profilePhoto} alt="Your profile" />
                  ) : (
                    user.fullname.slice(0, 1)
                  )}
                </span>
                <span className="profile-role">
                  <Check size={13} /> Job seeker
                </span>
                <h2>{user.fullname}</h2>
                <p className="profile-bio">
                  {user.profile.bio ||
                    'A story in the making. Add a short bio to introduce yourself.'}
                </p>
                <div className="profile-contacts">
                  <p>
                    <Mail size={16} />
                    {user.email}
                  </p>
                  <p>
                    <Phone size={16} />
                    {user.phoneNumber}
                  </p>
                </div>
                <h3>Your toolkit</h3>
                <div className="skill-tags">
                  {user.profile.skills.length ? (
                    user.profile.skills.map((skill) => <span key={skill}>{skill}</span>)
                  ) : (
                    <p className="muted-copy">No skills added yet. What are you great at?</p>
                  )}
                </div>
                <div className="resume-block">
                  <span>
                    <FileText size={21} />
                  </span>
                  <div>
                    <h3>Your resume</h3>
                    {user.profile.resumeOriginalName ? (
                      <a target="_blank" rel="noreferrer" href={apiUrl('/user/resume')}>
                        {user.profile.resumeOriginalName}
                      </a>
                    ) : (
                      <p>No resume uploaded.</p>
                    )}
                  </div>
                </div>
              </div>
            </section>
            <div className="profile-nudge">
              <Sprout size={27} />
              <p>There’s no one else quite like you. Let your profile show it.</p>
            </div>
          </aside>
          <section className="surface applications-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">EVERY STEP COUNTS</p>
                <h2>Your applications</h2>
              </div>
              <span className="soft-pill">Your journey, in view</span>
            </div>
            <AppliedJobTable />
          </section>
        </div>
        <UpdateProfileDialog open={open} setOpen={setOpen} />
      </main>
      <Footer />
    </>
  );
}
