import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { userService, mediaService, authService, eventService, badgeService, observationService } from '../services/api';
import { DEFAULT_USER_IMAGE } from '../utils/constants';
import { ProfileSkeleton } from '../components/ui/Skeleton';
import ProfileAvatarBanner from '../components/profile/ProfileAvatarBanner';
import ProfileEditForm from '../components/profile/ProfileEditForm';
import ProfileTabs from '../components/profile/ProfileTabs';
import ProfileEventsTab from '../components/profile/ProfileEventsTab';
import ProfileMediaTab from '../components/profile/ProfileMediaTab';
import ProfileBadgesTab from '../components/profile/ProfileBadgesTab';
import ProfileObservationsTab from '../components/profile/ProfileObservationsTab';
import ProfileAccountSettings from '../components/profile/ProfileAccountSettings';
import ProfileImpactSummary from '../components/profile/ProfileImpactSummary';
import LevelProgress from '../components/profile/LevelProgress';
import { FiArrowLeft, FiAward, FiEdit2, FiMapPin } from 'react-icons/fi';

const UserProfile = () => {
  const { userId: urlUserId } = useParams();
  const currentAuthUser = authService.getCurrentUser();

  // URL'de userId yoksa ve kullanıcı giriş yapmışsa, kendi profilini göster
  const userId = urlUserId || (currentAuthUser ? currentAuthUser.userId : null);

  const [user, setUser] = useState(null);
  const [userMedia, setUserMedia] = useState([]);
  const [userEvents, setUserEvents] = useState([]);
  const [userPoints, setUserPoints] = useState(0);
  const [userBadges, setUserBadges] = useState([]);
  const [observations, setObservations] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCurrentUser, setIsCurrentUser] = useState(false);
  const [activeTab, setActiveTab] = useState('etkinlikler');
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ name: '', surname: '', email: '', bio: '', city: '' });

  useEffect(() => {
    if (!userId) {
      setError('Kullanıcı bulunamadı veya giriş yapılmadı.');
      setLoading(false);
      return;
    }

    const fetchUserData = async () => {
      try {
        setLoading(true);
        let loadedUser = null;

        try {
          const userResponse = await userService.getUserProfile(userId);
          const userData = userResponse.data;
          loadedUser = userData;
          setUser(userData);
          setFormData({
            name: userData.name || '',
            surname: userData.surname || '',
            email: userData.email || '',
            bio: userData.bio || '',
            city: userData.city || '',
          });
        } catch {
          setError('Kullanıcı bilgileri yüklenirken bir hata oluştu.');
          setUser({ name: 'Kullanıcı', surname: 'Bulunamadı', profileImage: DEFAULT_USER_IMAGE });
        }

        try {
          const mediaResponse = await mediaService.getUserMedia(userId);
          setUserMedia(mediaResponse.data || []);
        } catch {
          setUserMedia([]);
        }

        try {
          const eventsResponse = await eventService.getUserEvents(userId);
          setUserEvents(eventsResponse?.data || []);
        } catch {
          setUserEvents([]);
        }

        const currentUser = authService.getCurrentUser();
        const ownProfile = !!currentUser && currentUser.userId === parseInt(userId, 10);
        setIsCurrentUser(ownProfile);

        // Oturumdaki fotoğraf bilgisini güncel tut (navbar'daki küçük avatar bunu kullanır)
        if (ownProfile && loadedUser) {
          authService.updateCurrentUser({ profileImage: loadedUser.profileImage || null });
        }

        try {
          const badgesResponse = await badgeService.getUserBadges(userId);
          setUserBadges(badgesResponse.data || []);
        } catch {
          setUserBadges([]);
        }

        // Gözlemler yalnızca kişinin kendisine açık
        if (ownProfile) {
          try {
            const observationsResponse = await observationService.getMine();
            setObservations(observationsResponse.data || []);
          } catch {
            setObservations([]);
          }
        } else {
          setObservations(null);
        }

        try {
          const pointsResponse = await eventService.getUserPoints(userId);
          setUserPoints(pointsResponse.data.totalPoints || 0);
        } catch {
          setUserPoints(0);
        }
      } catch {
        setError('Kullanıcı bilgileri yüklenirken bir hata oluştu.');
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [userId]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePhotoSelected = async (file) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Dosya boyutu 5MB'ı aşamaz.");
      return;
    }
    setUploadingPhoto(true);
    try {
      const response = await userService.uploadProfileImage(userId, file);
      const profileImage = response.data.filePath;
      setUser((prev) => ({ ...prev, profileImage }));
      authService.updateCurrentUser({ profileImage });
      toast.success('Profil fotoğrafın güncellendi.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Profil fotoğrafı yüklenirken bir hata oluştu.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await userService.updateProfile(userId, formData);
      setUser((prev) => ({ ...prev, ...formData }));
      authService.updateCurrentUser(formData);
      setIsEditing(false);
      toast.success('Profiliniz başarıyla güncellendi!');
    } catch (err) {
      const message = typeof err.response?.data === 'string' ? err.response.data : err.response?.data?.message;
      toast.error(message || 'Profil güncellenirken bir hata oluştu. Lütfen tekrar deneyin.');
    }
  };

  const isOrganizer = (event) => event.isOrganizer || Number(event.createdBy) === Number(userId);

  if (loading) {
    return <ProfileSkeleton />;
  }

  if (error) {
    return (
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
        <div className="alert alert-danger" role="alert">{error}</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
        <div className="alert alert-notice">Kullanıcı bulunamadı.</div>
      </div>
    );
  }

  return (
    <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
      {/* Üst başlık ve gezinti */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-title-lg text-ink">
              {isCurrentUser ? 'Profilim' : `${user?.name || 'Kullanıcı'} Profili`}
            </h1>
            <nav className="text-body-sm text-ink-muted mt-1" aria-label="Sayfa yolu">
              <Link to="/" className="hover:text-primary hover:underline underline-offset-2">Ana sayfa</Link>
              <span className="mx-2">/</span>
              <span>Profil</span>
              {!isCurrentUser && <span className="mx-2">/</span>}
              {!isCurrentUser && <span>{user?.name || 'Kullanıcı'}</span>}
            </nav>
          </div>

          {!isCurrentUser && (
            <button onClick={() => window.history.back()} className="btn btn-ghost btn-sm">
              <FiArrowLeft size={16} aria-hidden="true" />
              Geri dön
            </button>
          )}
        </div>
      </div>

      <div className="card overflow-hidden">
        <ProfileAvatarBanner
          user={user}
          canEdit={isCurrentUser}
          uploading={uploadingPhoto}
          onPhotoSelected={handlePhotoSelected}
        />

        <div className="pt-20 px-5 sm:px-8 pb-8">
          {isEditing ? (
            <ProfileEditForm
              formData={formData}
              onChange={handleInputChange}
              onSubmit={handleSubmit}
              onCancel={() => setIsEditing(false)}
            />
          ) : (
            <>
              <h2 className="text-title-md text-ink">
                {user.name} {user.surname}
              </h2>
              {isCurrentUser && user.email && (
                <p className="text-body text-ink-muted mt-1">{user.email}</p>
              )}
              {user.city && (
                <p className="flex items-center gap-1.5 text-body-sm text-ink-muted mt-1">
                  <FiMapPin size={14} aria-hidden="true" /> {user.city}
                </p>
              )}
              {user.bio && <p className="text-body text-ink mt-3 max-w-prose whitespace-pre-line">{user.bio}</p>}
              <LevelProgress points={userPoints} />

              <ProfileImpactSummary
                observations={observations === null ? null : observations.length}
                joined={userEvents.filter((event) => !isOrganizer(event)).length}
                organized={userEvents.filter(isOrganizer).length}
                badges={userBadges.length}
              />

              {userBadges.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('rozetler')}
                  className="mt-4 flex items-center gap-2 text-body-sm text-ink-muted hover:text-primary"
                  title="Tüm rozetleri gör"
                >
                  <span className="flex -space-x-2">
                    {userBadges.slice(-3).map((badge) => (
                      <span
                        key={badge.badgeId}
                        className="w-8 h-8 rounded-full bg-primary-soft text-primary border-2 border-white flex items-center justify-center"
                        title={badge.badgeName}
                      >
                        <FiAward size={14} aria-hidden="true" />
                      </span>
                    ))}
                  </span>
                  {userBadges.length > 3 ? `+${userBadges.length - 3} rozet daha` : 'Rozetleri gör'}
                </button>
              )}

              {isCurrentUser && (
                <div className="mt-6">
                  <button
                    onClick={() => setIsEditing(true)}
                    className="btn btn-secondary"
                  >
                    <FiEdit2 size={18} aria-hidden="true" />
                    Profili düzenle
                  </button>
                </div>
              )}
            </>
          )}

          <div className="mt-8 border-t border-line pt-6">
            <ProfileTabs activeTab={activeTab} onChange={setActiveTab} isCurrentUser={isCurrentUser} />
            <div className="py-6">
              {activeTab === 'medya' ? (
                <ProfileMediaTab userId={userId} media={userMedia} setMedia={setUserMedia} isCurrentUser={isCurrentUser} />
              ) : activeTab === 'rozetler' ? (
                <ProfileBadgesTab badges={userBadges} ownerId={userId} isCurrentUser={isCurrentUser} />
              ) : activeTab === 'gozlemler' && isCurrentUser ? (
                <ProfileObservationsTab observations={observations} />
              ) : activeTab === 'ayarlar' && isCurrentUser ? (
                <ProfileAccountSettings userId={userId} />
              ) : (
                <ProfileEventsTab events={userEvents} userId={userId} />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
