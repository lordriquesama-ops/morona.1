import { useState, useEffect } from 'react';
import { useData } from '../../context/DataContext';
import { Button, Card, Form, Input, message, Tabs, Typography } from 'antd';
import { SaveOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;
const { TextArea } = Input;
const { TabPane } = Tabs;

export const AdminSettings = () => {
  const { receiptInfo, updateReceiptInfo, currentUser } = useData();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (receiptInfo) {
      form.setFieldsValue({
        hotelName: receiptInfo.hotelName || '',
        address: receiptInfo.address || '',
        phone: receiptInfo.phone || '',
        email: receiptInfo.email || '',
        website: receiptInfo.website || '',
        taxInfo: receiptInfo.taxInfo || '',
        footerNote: receiptInfo.footerNote || '',
      });
    }
  }, [receiptInfo, form]);

  const handleSave = async () => {
    try {
      setLoading(true);
      const values = await form.validateFields();
      await updateReceiptInfo(values);
      message.success('Receipt information updated successfully');
    } catch (error) {
      console.error('Error saving receipt info:', error);
      message.error('Failed to update receipt information');
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser?.isAdmin) {
    return (
      <div style={{ padding: '24px' }}>
        <Title level={4}>Access Denied</Title>
        <Text>You don't have permission to access this page.</Text>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px' }}>
      <Title level={2}>Admin Settings</Title>
      
      <Tabs defaultActiveKey="receipt">
        <TabPane tab="Receipt Information" key="receipt">
          <Card 
            title="Receipt Information" 
            style={{ marginBottom: '24px' }}
            extra={
              <Button 
                type="primary" 
                icon={<SaveOutlined />} 
                onClick={handleSave}
                loading={loading}
              >
                Save Changes
              </Button>
            }
          >
            <Form form={form} layout="vertical">
              <Form.Item
                name="hotelName"
                label="Hotel Name"
                rules={[{ required: true, message: 'Please enter the hotel name' }]}
              >
                <Input placeholder="e.g., Mirona Hotel" />
              </Form.Item>
              
              <Form.Item
                name="address"
                label="Address"
                rules={[{ required: true, message: 'Please enter the hotel address' }]}
              >
                <TextArea rows={2} placeholder="Full address of the hotel" />
              </Form.Item>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <Form.Item
                  name="phone"
                  label="Phone Number"
                  rules={[{ required: true, message: 'Please enter a contact number' }]}
                >
                  <Input placeholder="e.g., +256 700 123456" />
                </Form.Item>
                
                <Form.Item
                  name="email"
                  label="Email"
                  rules={[
                    { required: true, message: 'Please enter an email address' },
                    { type: 'email', message: 'Please enter a valid email' }
                  ]}
                >
                  <Input placeholder="e.g., info@mironahotel.com" />
                </Form.Item>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <Form.Item
                  name="website"
                  label="Website"
                >
                  <Input placeholder="e.g., https://mironahotel.com" />
                </Form.Item>
                
                <Form.Item
                  name="taxInfo"
                  label="Tax Information"
                >
                  <Input placeholder="e.g., VAT No: 123456789" />
                </Form.Item>
              </div>
              
              <Form.Item
                name="footerNote"
                label="Receipt Footer Note"
              >
                <TextArea 
                  rows={3} 
                  placeholder="Thank you for staying with us! We hope to see you again soon." 
                />
              </Form.Item>
            </Form>
          </Card>
        </TabPane>
      </Tabs>
    </div>
  );
};

export default AdminSettings;
