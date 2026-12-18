import React, { useEffect, useState } from 'react';
import { Heart, MapPin, MessageCircle, PenSquare, Send, Trash2 } from 'lucide-react';
import { apiFetch } from '../api/client';
import { SmartImage } from '../components/SmartImage';
import { useAuth } from '../context/AuthContext';
import type { CommunityComment, CommunityPost } from '../types';

export function CommunityPage() {
  const { user, showToast } = useAuth();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [showComposer, setShowComposer] = useState(false);
  const [commentInputs, setCommentInputs] = useState<Record<number, string>>({});

  const [newPost, setNewPost] = useState({
    author_name: user?.name || 'Minh Huy',
    author_email: user?.email || 'minhhuy.travel@gmail.com',
    title: '',
    location: '',
    category: 'Culture' as 'Culture' | 'Food' | 'Nature' | 'Adventure',
    content: '',
    image_url: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=900&q=80',
  });

  useEffect(() => {
    apiFetch<CommunityPost[]>('/community/posts').then(setPosts).catch(() => {});
  }, []);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await apiFetch<CommunityPost>('/community/posts', {
        method: 'POST',
        body: JSON.stringify(newPost),
      });
      setPosts((prev) => [created, ...prev]);
      setShowComposer(false);
      setNewPost({ ...newPost, title: '', location: '', content: '' });
      showToast('Đã đăng bài chia sẻ kinh nghiệm lên cộng đồng!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi đăng bài', 'error');
    }
  };

  const handleLike = async (postId: number) => {
    const res = await apiFetch<{ id: number; likes_count: number }>(`/community/posts/${postId}/like`, {
      method: 'POST',
    });
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, likes_count: res.likes_count } : p)));
  };

  const handleDelete = async (postId: number) => {
    await apiFetch(`/community/posts/${postId}`, { method: 'DELETE' });
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    showToast('Đã xóa bài viết.', 'info');
  };

  const handleComment = async (e: React.FormEvent, postId: number) => {
    e.preventDefault();
    const content = (commentInputs[postId] || '').trim();
    if (!content) return;

    try {
      const created = await apiFetch<CommunityComment>(`/community/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({
          author_name: user?.name || 'Minh Huy',
          content,
        }),
      });
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, created] } : p))
      );
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi gửi bình luận', 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Cộng đồng Chia sẻ Trải nghiệm</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Review chân thực, kinh nghiệm du lịch tự túc và thảo luận cùng hàng ngàn tín đồ xê dịch
          </p>
        </div>
        <button
          onClick={() => setShowComposer((s) => !s)}
          className="self-start inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700 transition"
        >
          <PenSquare className="w-4 h-4" />
          {showComposer ? 'Đóng khung viết bài' : 'Viết Bài Chia sẻ Mới'}
        </button>
      </div>

      {showComposer && (
        <form
          onSubmit={handleCreatePost}
          className="rounded-3xl bg-white border border-teal-200 p-6 space-y-3.5 shadow-md"
        >
          <h2 className="font-bold text-base text-slate-900">Tạo Bài Review Chuyến đi</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={newPost.author_name}
              onChange={(e) => setNewPost({ ...newPost, author_name: e.target.value })}
              placeholder="Tên tác giả"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              required
            />
            <input
              type="email"
              value={newPost.author_email}
              onChange={(e) => setNewPost({ ...newPost, author_email: e.target.value })}
              placeholder="Email"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              required
            />
            <select
              value={newPost.category}
              onChange={(e) =>
                setNewPost({
                  ...newPost,
                  category: e.target.value as 'Culture' | 'Food' | 'Nature' | 'Adventure',
                })
              }
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="Culture">Văn hóa (Culture)</option>
              <option value="Nature">Thiên nhiên (Nature)</option>
              <option value="Food">Ẩm thực (Food)</option>
              <option value="Adventure">Phiêu lưu (Adventure)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newPost.title}
              onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
              placeholder="Tiêu đề bài viết ấn tượng..."
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              required
            />
            <input
              type="text"
              value={newPost.location}
              onChange={(e) => setNewPost({ ...newPost, location: e.target.value })}
              placeholder="Địa điểm (VD: Sa Pa, Lào Cai)"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              required
            />
          </div>

          <input
            type="url"
            value={newPost.image_url}
            onChange={(e) => setNewPost({ ...newPost, image_url: e.target.value })}
            placeholder="URL ảnh minh họa chuyến đi"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />

          <textarea
            rows={4}
            value={newPost.content}
            onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
            placeholder="Chia sẻ lịch trình, chi phí, góc chụp ảnh đẹp..."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            required
          />

          <button
            type="submit"
            className="rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition"
          >
            Đăng Bài Viết
          </button>
        </form>
      )}

      {/* Feed Cards */}
      <div className="space-y-6">
        {posts.map((post) => (
          <article
            key={post.id}
            className="rounded-3xl bg-white border border-slate-200/80 overflow-hidden shadow-xs"
          >
            <div className="p-5 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-900">{post.author_name}</span>
                  <span className="rounded-full bg-teal-50 text-teal-700 px-2.5 py-0.5 text-[11px] font-bold">
                    {post.category}
                  </span>
                </div>
                <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3 text-teal-600" /> {post.location}
                </div>
              </div>
              <button
                onClick={() => handleDelete(post.id)}
                title="Xóa bài viết"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {post.image_url && (
              <SmartImage
                src={post.image_url}
                alt={post.title}
                fallbackLabel={post.location}
                className="w-full h-72 object-cover"
              />
            )}

            <div className="p-6 space-y-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">{post.title}</h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed whitespace-pre-line">{post.content}</p>
              </div>

              <div className="flex items-center gap-4 pt-2 border-t border-slate-100">
                <button
                  onClick={() => handleLike(post.id)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 text-rose-600 px-3.5 py-1.5 text-xs font-bold hover:bg-rose-100 transition"
                >
                  <Heart className="w-3.5 h-3.5 fill-current" /> {post.likes_count} Yêu thích
                </button>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <MessageCircle className="w-4 h-4" /> {post.comments.length} bình luận
                </span>
              </div>

              {/* Structured Comments */}
              <div className="space-y-2.5 bg-slate-50 rounded-2xl p-4">
                {post.comments.map((cm) => (
                  <div key={cm.id} className="text-xs">
                    <span className="font-bold text-slate-900">{cm.author_name}: </span>
                    <span className="text-slate-700">{cm.content}</span>
                  </div>
                ))}

                <form onSubmit={(e) => handleComment(e, post.id)} className="flex gap-2 pt-2">
                  <input
                    type="text"
                    value={commentInputs[post.id] || ''}
                    onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                    placeholder="Viết bình luận hỏi đáp kinh nghiệm..."
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-teal-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-600 transition flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" /> Gửi
                  </button>
                </form>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
