import React, { useState, useMemo } from 'react';
import { Modal, Select, Button, Spin, Input } from 'antd';
import { SearchOutlined } from '@ant-design/icons';

const { Option } = Select;

const CountrySelector = ({
  visible,
  onClose,
  onSelect,
  countries = [],
  loading,
  selectedCountries = [],
  allCountryData = [],
}) => {
  const [selectedCountry, setSelectedCountry] = useState(null);

  const filteredCountries = useMemo(() => {
    const selectedRegions = allCountryData.map(item => item.region.toLowerCase());

    return countries.filter(country => {
      const countryNameLower = country.name.toLowerCase();
      return !selectedRegions.includes(countryNameLower);
    }).sort((a, b) => {
      if (a.name === 'India') return -1;
      if (b.name === 'India') return 1;
      return a.name.localeCompare(b.name);
    });
  }, [countries, allCountryData]);

  const handleCountrySelect = (value, option) => {
    const selectedCountry = countries.find(c => c.codeIso3 === value);
    setSelectedCountry(selectedCountry);
  };

  const handleSave = () => {
    if (selectedCountry) {
      onSelect(selectedCountry);
      handleClose();
    }
  };

  const handleClose = () => {
    setSelectedCountry(null);
    onClose();
  };

  return (
    <Modal
      title="Add country specific pricing"
      visible={visible}
      onCancel={handleClose}
      footer={[
        <Button key="back" onClick={handleClose}>
          Cancel
        </Button>,
        <Button
          key="submit"
          type="primary"
          disabled={!selectedCountry}
          onClick={handleSave}
        >
          Save
        </Button>,
      ]}
      className="country-selector-dialog"
    >
      {loading ? (
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <Spin />
        </div>
      ) : (
        <Select
          style={{ width: '100%' }}
          placeholder="Select a country"
          onChange={handleCountrySelect}
          optionLabelProp="label"
          showSearch
          filterOption={(input, option) =>
            option.label.toLowerCase().includes(input.toLowerCase())
          }
          value={selectedCountry?.codeIso3}
        >
          {filteredCountries.map(country => (
            <Option key={country.code} value={country.codeIso3} label={country.name}>
              <div className="country-option">
                <img
                  src={country.flag}
                  alt={`${country.name} flag`}
                  style={{ width: 20, height: 14 }}
                />
                <span>{country.name}</span>
              </div>
            </Option>
          ))}
        </Select>
      )}
    </Modal>
  );
};

export default CountrySelector;
