'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { FixedSidebar, PageType } from '@/components/fixed-sidebar';
import { ClassDashboardPage } from '@/components/class-dashboard-page';
import { GroupDashboardPage } from '@/components/group-dashboard-page';
import { MultiDimensionPage } from '@/components/multi-dimension-page';
import { ChannelComparisonPage } from '@/components/channel-comparison-page';
import { MonitorComparisonPage } from '@/components/monitor-comparison-page';
import { ClassData, User, DatasetSummary } from '@/types';

const VALID_PAGES: PageType[] = ['class', 'group', 'multi', 'channel', 'monitor'];

function DashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState<PageType>(() => {
    const pageParam = searchParams.get('page');
    if (pageParam && VALID_PAGES.includes(pageParam as PageType)) {
      return pageParam as PageType;
    }
    return 'class';
  });

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [classData, setClassData] = useState<ClassData[]>([]);
  const [groupData, setGroupData] = useState<ClassData[]>([]);
  const [datasets, setDatasets] = useState<DatasetSummary[]>([]);
  const [currentDatasetId, setCurrentDatasetId] = useState<number | null>(null);

  // 认证检查
  useEffect(() => {
    const token = localStorage.getItem('auth-token');
    const savedUser = localStorage.getItem('auth-user');
    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
      // 验证token是否有效
      fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
        .then(res => {
          if (!res.ok) throw new Error();
          return res.json();
        })
        .then(() => setAuthLoading(false))
        .catch(() => {
          localStorage.removeItem('auth-token');
          localStorage.removeItem('auth-user');
          router.push('/login');
        });
    } else {
      router.push('/login');
    }
  }, [router]);

  // 加载数据集列表
  const loadDatasets = useCallback(async () => {
    try {
      const token = localStorage.getItem('auth-token');
      const res = await fetch('/api/datasets', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const { datasets: list } = await res.json();
        setDatasets(list);
        // 自动加载最新的数据集
        if (list.length > 0 && !currentDatasetId) {
          loadDatasetData(list[0].id);
          setCurrentDatasetId(list[0].id);
        }
      }
    } catch (error) {
      console.error('加载数据集失败:', error);
    }
  }, [currentDatasetId]);

  // 加载具体数据集的数据
  const loadDatasetData = async (id: number) => {
    try {
      const token = localStorage.getItem('auth-token');
      const res = await fetch(`/api/datasets/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const { dataset } = await res.json();
        if (dataset.type === 'class') {
          setClassData(dataset.data);
        } else {
          setGroupData(dataset.data);
        }
      }
    } catch (error) {
      console.error('加载数据失败:', error);
    }
  };

  // 首次登录后加载用户数据
  useEffect(() => {
    if (user) {
      loadDatasets();
    }
  }, [user, loadDatasets]);

  // 从localStorage迁移数据（仅首次）
  useEffect(() => {
    if (!user || datasets.length > 0) return;

    const migrateFromLocalStorage = async () => {
      const classStr = localStorage.getItem('class-dashboard-data');
      const groupStr = localStorage.getItem('group-dashboard-data');
      const token = localStorage.getItem('auth-token');
      if (!token) return;

      try {
        if (classStr) {
          const data = JSON.parse(classStr);
          if (data.length > 0) {
            await fetch('/api/datasets', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ name: '班级数据 (导入)', type: 'class', data }),
            });
            localStorage.removeItem('class-dashboard-data');
          }
        }
        if (groupStr) {
          const data = JSON.parse(groupStr);
          if (data.length > 0) {
            await fetch('/api/datasets', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ name: '小组数据 (导入)', type: 'group', data }),
            });
            localStorage.removeItem('group-dashboard-data');
          }
        }
        // 重新加载列表
        loadDatasets();
      } catch (error) {
        console.error('迁移本地数据失败:', error);
      }
    };

    migrateFromLocalStorage();
  }, [user, datasets.length, loadDatasets]);

  const saveClassData = async (data: ClassData[]) => {
    setClassData(data);
    // 保存到最新一个class类型的数据集，或创建新的
    const classDataset = datasets.find(d => d.type === 'class');
    const token = localStorage.getItem('auth-token');
    if (token && classDataset) {
      await fetch(`/api/datasets/${classDataset.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ data }),
      });
      loadDatasets();
    } else if (token && data.length > 0) {
      await fetch('/api/datasets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: `班级数据 ${new Date().toLocaleDateString('zh-CN')}`, type: 'class', data }),
      });
      loadDatasets();
    }
  };

  const saveGroupData = async (data: ClassData[]) => {
    setGroupData(data);
    const groupDataset = datasets.find(d => d.type === 'group');
    const token = localStorage.getItem('auth-token');
    if (token && groupDataset) {
      await fetch(`/api/datasets/${groupDataset.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ data }),
      });
      loadDatasets();
    } else if (token && data.length > 0) {
      await fetch('/api/datasets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: `小组数据 ${new Date().toLocaleDateString('zh-CN')}`, type: 'group', data }),
      });
      loadDatasets();
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('auth-token');
    localStorage.removeItem('auth-user');
    router.push('/login');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <p className="text-gray-500">加载中...</p>
      </div>
    );
  }

  return (
    <>
      <FixedSidebar
        currentPage={currentPage}
        onPageChange={setCurrentPage}
        username={user?.username}
        datasets={datasets}
        currentDatasetId={currentDatasetId}
        onDatasetChange={(id) => {
          setCurrentDatasetId(id);
          loadDatasetData(id);
        }}
        onLogout={handleLogout}
      />
      <div style={{ display: currentPage === 'class' ? 'block' : 'none' }}>
        <ClassDashboardPage
          initialData={classData}
          onDataUpdate={saveClassData}
        />
      </div>
      <div style={{ display: currentPage === 'group' ? 'block' : 'none' }}>
        <GroupDashboardPage
          initialData={groupData}
          onDataUpdate={saveGroupData}
        />
      </div>
      <div style={{ display: currentPage === 'multi' ? 'block' : 'none' }}>
        <MultiDimensionPage classData={classData} groupData={groupData} />
      </div>
      <div style={{ display: currentPage === 'channel' ? 'block' : 'none' }}>
        <ChannelComparisonPage initialData={classData.length > 0 ? classData : groupData} />
      </div>
      <div style={{ display: currentPage === 'monitor' ? 'block' : 'none' }}>
        <MonitorComparisonPage initialData={classData.length > 0 ? classData : groupData} />
      </div>
    </>
  );
}

export default function Home() {
  return (
    <Suspense>
      <DashboardContent />
    </Suspense>
  );
}
