const trendingTopics = [
  { id: 1, topic: '#Technology', posts: '12.5K', category: 'Tech' },
  { id: 2, topic: '#Innovation', posts: '8.2K', category: 'Business' },
  { id: 3, topic: '#StartupLife', posts: '5.1K', category: 'Entrepreneurship' },
  { id: 4, topic: '#Coding', posts: '3.8K', category: 'Development' },
  { id: 5, topic: '#FutureTech', posts: '2.3K', category: 'Tech' },
  { id: 6, topic: '#AI', posts: '1.9K', category: 'Artificial Intelligence' }
];

const TrendingWidget = () => {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-5 border-b border-gray-100">
        <h3 className="text-lg font-bold text-gray-900">Trending</h3>
        <p className="text-sm text-gray-500 mt-1">Hot topics in your network</p>
      </div>
      
      <div className="divide-y divide-gray-50">
        {trendingTopics.map((topic) => (
          <div
            key={topic.id}
            className="p-4 hover:bg-gray-50 cursor-pointer transition duration-200"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-gray-900 hover:text-violet-600 transition">
                  {topic.topic}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">{topic.category}</p>
              </div>
              <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                {topic.posts} posts
              </span>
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

export default TrendingWidget;
