import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from '../../utils/axios';
import toast from 'react-hot-toast';

const FollowRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const response = await axios.get('/follow/requests');
      setRequests(response.data.requests);
    } catch (error) {
      toast.error('Failed to load follow requests');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (requestId) => {
    try {
      await axios.put(`/follow/requests/${requestId}`, { status: 'accepted' });
      setRequests(prev => prev.filter(req => req._id !== requestId));
      toast.success('Follow request accepted');
    } catch (error) {
      toast.error('Failed to accept request');
    }
  };

  const handleReject = async (requestId) => {
    try {
      await axios.put(`/follow/requests/${requestId}`, { status: 'rejected' });
      setRequests(prev => prev.filter(req => req._id !== requestId));
      toast.success('Follow request rejected');
    } catch (error) {
      toast.error('Failed to reject request');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 text-center">
        <p className="text-gray-500">No pending follow requests</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="p-4 border-b">
        <h3 className="text-lg font-semibold text-gray-900">Follow Requests</h3>
      </div>
      
      <div className="divide-y">
        {requests.map(request => (
          <div key={request._id} className="p-4 hover:bg-gray-50">
            <div className="flex items-center justify-between">
              <Link
                to={`/profile/${request.requester._id}`}
                className="flex items-center space-x-3 flex-1 min-w-0"
              >
                <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                  {request.requester.fullName?.charAt(0) || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">
                    {request.requester.fullName}
                  </p>
                  <p className="text-sm text-gray-500">
                    wants to follow you
                  </p>
                </div>
              </Link>
              
              <div className="flex space-x-2 ml-4">
                <button
                  onClick={() => handleAccept(request._id)}
                  className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
                >
                  Accept
                </button>
                <button
                  onClick={() => handleReject(request._id)}
                  className="px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FollowRequests;