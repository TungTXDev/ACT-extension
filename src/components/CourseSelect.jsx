import { Form, Select } from 'antd';
import { DownOutlined, BookOutlined  } from '@ant-design/icons';

function CourseSelect() {
    const courses = [
        { value: 'javascript', label: 'JavaScript Cơ bản' },
        { value: 'react', label: 'React Advanced' },
        { value: 'nodejs', label: 'Node.js Backend' },
        { value: 'python', label: 'Python cho Data Science' },
        { value: 'devops', label: 'DevOps & CI/CD' },
        { value: 'typescript', label: 'TypeScript Master' },
        { value: 'docker', label: 'Docker & Kubernetes' },
        { value: 'aws', label: 'AWS Cloud Architect' }
    ];

    return (
        <Form.Item
            label={
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <BookOutlined />
                    Chọn khóa học
                </span>
            }
            name="course"
        >
            <Select
                placeholder="Chọn một khóa học"
                size="large"
                className="custom-select"
                suffixIcon={<DownOutlined />}
                placement="bottomLeft"
                getPopupContainer={(trigger) => trigger.parentNode}
                listHeight={250}
                options={courses}
            />
        </Form.Item>
    );
}

export default CourseSelect;
