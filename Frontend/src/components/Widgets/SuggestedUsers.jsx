const suggestedUsers = [
  { id: 1, name: 'John Doe', username: '@johnd', followers: '1.2K', avatar: 'JD', bio: 'Tech enthusiast' },
  { id: 2, name: 'Jane Smith', username: '@janes', followers: '950', avatar: 'JS', bio: 'Product Designer' },
  { id: 3, name: 'Alex Johnson', username: '@alexj', followers: '2.1K', avatar: 'AJ', bio: 'Software Engineer' },
  { id: 4, name: 'Sarah Wilson', username: '@sarahw', followers: '1.5K', avatar: 'SW', bio: 'Marketing Pro' },
  { id: 5, name: 'Mike Brown', username: '@mikeb', followers: '890', avatar: 'MB', bio: 'Startup Founder' }
];

const SuggestedUsers = () => {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-5 border-b border-gray-100">
        <h3 className="text-lg font-bold text-gray-900">Suggested Users</h3>
        <p className="text-sm text-gray-500 mt-1">People you might want to follow</p>
      </div>
      
      <div className="divide-y divide-gray-50">
        {suggestedUsers.map((user) => (
          <div
            key={user.id}
            className="p-4 hover:bg-gray-50 transition duration-200"
          >
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-violet-400 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                {user.avatar}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 truncate">{user.name}</p>
                <p className="text-xs text-gray-500">{user.username}</p>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2 ml-13">{user.bio}</p>
            <div className="flex items-center justify-between mt-3 ml-13">
              <span className="text-xs text-gray-500">{user.followers} followers</span>
              <button className="px-3 py-1.5 bg-violet-600 text-white text-xs font-medium rounded-lg hover:bg-violet-700 transition">
                Follow
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-gray-50">
        <button className="w-full text-sm font-medium text-violet-600 hover:text-violet-700 transition">
          Show more
        </button>
      </div>
    </div>
  );
};

export default SuggestedUsers;
