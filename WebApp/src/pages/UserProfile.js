import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { userService, mediaService, authService, eventService } from '../services/api';
import { DEFAULT_USER_IMAGE } from '../utils/constants';
import { ProfileSkeleton } from '../components/ui/Skeleton';
import ProfileAvatarBanner from '../components/profile/ProfileAvatarBanner';
import ProfileEditForm from '../components/profile/ProfileEditForm';
import ProfileTabs from '../components/profile/ProfileTabs';
import ProfileEventsTab from '../components/profile/ProfileEventsTab';
import ProfileMediaTab from '../components/profile/ProfileMediaTab';
import ProfileBadgesTab from '../components/profile/ProfileBadgesTab';

const UserProfile = () => {
  const { userId: urlUserId } = useParams();
  const currentAuthUser = authService.getCurrentUser();

  // URL'de userId yoksa ve kullanıcı giriş yapmışsa, kendi profilini göster
  const userId = urlUserId || (currentAuthUser ? currentAuthUser.userId : null);

  const [user, setUser] = useState(null);
  const [userMedia, setUserMedia] = useState([]);
  const [userEvents, setUserEvents] = useState([]);
  const [userPoints, setUserPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCurrentUser, setIsCurrentUser] = useState(false);
  const [activeTab, setActiveTab] = useState('etkinlikler');
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ name: '', surname: '', email: '' });

  useEffect(() => {
    if (!userId) {
      setError('Kullanıcı bulunamadı veya giriş yapılmadı.');
      setLoading(false);
      return;
    }

    const fetchUserData = async () => {
      try {
        setLoading(true);

        try {
          const userResponse = await userService.getUserProfile(userId);
          const userData = userResponse.data;
          setUser(userData);
          setFormData({
            name: userData.name || '',
            surname: userData.surname || '',
            email: userData.email || '',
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
        setIsCurrentUser(currentUser && currentUser.userId === parseInt(userId, 10));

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

  if (loading) {
    return <ProfileSkeleton />;
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded">{error}</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-gray-100 border border-gray-200 text-gray-700 px-4 py-3 rounded">Kullanıcı bulunamadı.</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Üst başlık ve gezinti */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              {isCurrentUser ? 'Profilim' : `${user?.name || 'Kullanıcı'} Profili`}
            </h1>
            <div className="text-sm text-gray-500 mt-1">
              <Link to="/" className="hover:text-brand-600">Ana Sayfa</Link>
              <span className="mx-2">/</span>
              <span>Profil</span>
              {!isCurrentUser && <span className="mx-2">/</span>}
              {!isCurrentUser && <span>{user?.name || 'Kullanıcı'}</span>}
            </div>
          </div>

          {!isCurrentUser && (
            <button onClick={() => window.history.back()} className="flex items-center text-brand-600 hover:text-brand-700">
              <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Geri Dön
            </button>
          )}
        </div>
      </div>

      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <ProfileAvatarBanner user={user} />

        <div className="pt-20 px-8 pb-8">
          {isEditing ? (
            <ProfileEditForm
              formData={formData}
              onChange={handleInputChange}
              onSubmit={handleSubmit}
              onCancel={() => setIsEditing(false)}
            />
          ) : (
            <>
              <h1 className="text-2xl font-bold text-gray-800">
                {user.name} {user.surname}
              </h1>
              <p className="text-gray-600 mt-1">{user.email}</p>
              <div className="mt-2 flex items-center space-x-2">
                <span className="bg-brand-100 text-brand-800 text-sm font-medium px-2.5 py-0.5 rounded">
                  Toplam Puan: {userPoints}
                </span>
              </div>

              {user.badges && user.badges.length > 0 && (
                <div className="mt-4">
                  <h2 className="text-lg font-semibold text-gray-700 mb-2">Rozetler</h2>
                  <div className="flex flex-wrap gap-2">
                    {user.badges.map((badge) => (
                      <div
                        key={badge.badgeId}
                        className="bg-brand-100 text-brand-800 text-xs px-2 py-1 rounded-full"
                        title={badge.badgeDescription}
                      >
                        {badge.badgeName}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {isCurrentUser && (
                <div className="mt-6">
                  <button
                    onClick={() => setIsEditing(true)}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500"
                  >
                    Profili Düzenle
                  </button>
                </div>
              )}
            </>
          )}

          <div className="mt-8 border-t border-gray-200 pt-6">
            <ProfileTabs activeTab={activeTab} onChange={setActiveTab} />
            <div className="py-6">
              {activeTab === 'medya' ? (
                <ProfileMediaTab userId={userId} media={userMedia} setMedia={setUserMedia} isCurrentUser={isCurrentUser} />
              ) : activeTab === 'rozetler' ? (
                <ProfileBadgesTab badges={user?.badges || []} />
              ) : (
                <ProfileEventsTab events={userEvents} />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
