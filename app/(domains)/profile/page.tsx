import { getProfile } from '@/lib/domains/profile/actions'

export default async function ProfilePage() {
  const result = await getProfile()
  const profile = result.success ? result.data : null

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-black dark:text-zinc-50">Personal Profile</h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            Manage your skills, experience, resumes, and cover letters
          </p>
        </div>

        {!profile ? (
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-12 text-center">
            <p className="text-zinc-500 dark:text-zinc-400 mb-4">No profile created yet</p>
            <p className="text-sm text-zinc-400 dark:text-zinc-500">
              Profile creation form coming soon
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-6">
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">Skills</h2>
              <div className="flex flex-wrap gap-2">
                {JSON.parse(profile.skills || '[]').map((skill: string) => (
                  <span
                    key={skill}
                    className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full text-sm"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-black dark:text-zinc-50">Resumes</h2>
                <button className="px-4 py-2 bg-black dark:bg-white text-white dark:text-black rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors text-sm">
                  Add Resume
                </button>
              </div>
              {profile.resumes.length === 0 ? (
                <p className="text-zinc-500 dark:text-zinc-400">No resumes yet</p>
              ) : (
                <div className="space-y-3">
                  {profile.resumes.map((resume) => (
                    <div
                      key={resume.id}
                      className="border border-zinc-200 dark:border-zinc-800 rounded-lg p-4"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-medium text-black dark:text-zinc-50">{resume.name}</h3>
                          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                            Version {resume.version} • Updated{' '}
                            {new Date(resume.updatedAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </p>
                          {resume.isActive && (
                            <span className="inline-block mt-2 px-2 py-1 text-xs bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded">
                              Active
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-black dark:text-zinc-50">Cover Letters</h2>
                <button className="px-4 py-2 bg-black dark:bg-white text-white dark:text-black rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors text-sm">
                  Add Cover Letter
                </button>
              </div>
              {profile.coverLetters.length === 0 ? (
                <p className="text-zinc-500 dark:text-zinc-400">No cover letters yet</p>
              ) : (
                <div className="space-y-3">
                  {profile.coverLetters.map((letter) => (
                    <div
                      key={letter.id}
                      className="border border-zinc-200 dark:border-zinc-800 rounded-lg p-4"
                    >
                      <h3 className="font-medium text-black dark:text-zinc-50">{letter.name}</h3>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                        Updated {new Date(letter.updatedAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

