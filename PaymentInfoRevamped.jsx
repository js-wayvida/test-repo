import React, { useEffect, useState } from "react";
import { Collapse, Button } from "antd";
import { DownOutlined } from "@ant-design/icons";
import { useSelector } from "react-redux";
import { LoadingOutlined, PlusCircleFilled } from "@ant-design/icons";
import { Spin } from "antd";
import institutionService from "service/Institution.service";

import PaymentForm from "./components/PaymentForm";
import CountrySpecificForm from "./components/CountrySpecificForm";
import CountrySelector from "./components/CountrySelector";
import { usePaymentForm, useCountries, useCountrySpecificPricing, useCurrenciesAndCommission } from "./hooks/usePaymentForm";
import { validatePaymentForm } from "./utils/validationUtils";
import { errorNotification, successNotification } from "constants/functions/notifications";
import GlobalIcon from "./assets/icons/global_icon.png";

const { Panel } = Collapse;

const PaymentInfoRevamped = ({ value, formData: initialFormData, setFormData: setParentFormData, getPaymentInfo, tenantData }) => {
  const { token } = useSelector((state) => state.auth);
  const [activeKey, setActiveKey] = useState(null);
  const [isCountrySelectorVisible, setIsCountrySelectorVisible] = useState(false);
  const userDetails = localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")) : null;
  const [selectedCountries, setSelectedCountries] = useState([]);
  const [apiCountryUpdates, setApiCountryUpdates] = useState({});
  const [tenantPaymentData, setTenantPaymentData] = useState(tenantData?.payment ?? {});
  const [tenantPricingConfig, setTenantPricingConfig] = useState(tenantData?.pricingConfig ?? {});

  // Custom hooks
  const { countries, loading: countriesLoading } = useCountries();
  const {
    countryPricing,
    addCountryPricing,
    updateCountryPricing,
    removeCountryPricing,
    loading: countryPricingLoading,
  } = useCountrySpecificPricing();
  const {
    currenciesData,
    loading: currenciesLoading,
    error,
    refetch,
    setCurrenciesData,
  } = useCurrenciesAndCommission();
  const globalData = tenantPricingConfig?.find(item => item.region === "Global" || item.region === "global") || null;
  const countrySpecificData = (currenciesData?.filter(item => item.region !== "Global" && item.region !== "global") || []).map(countryData => {
    const matchingCountry = countries?.find(c => c.name.toLowerCase() === countryData.region.toLowerCase());
    const regionKey = countryData.region.toLowerCase();
    const mergedData = {
      ...countryData,
      currencies: matchingCountry?.currencies || [],
      ...(apiCountryUpdates[regionKey] || {})
    };
    return mergedData;
  });

  const allCountryData = [
    ...countrySpecificData,
    ...countryPricing.map(country => ({
      region: country.countryName,
      regionIso3: country.regionIso3,
      currency: country.currency,
      taxType: country.taxType,
      paymentGateway: country.paymentGateway,
      currencies: country.currencies,
      id: country.id,
      isLocal: true,
    }))
  ];

  useEffect(() => {
    if (value === "paymentUpdate") {
      setActiveKey("1");
    } else {
      setActiveKey(null);
    }
  }, [value]);

  const updatePaymentInfo = async (formData, token) => {
    const tempobj = {
      regionIso3: formData.region || "global",
      currency: formData.currency,
      taxType: formData.taxType,
      // gstin: formData.gstin,
      taxRate: parseInt(formData.taxRate || 0),
      paymentGateway: formData.paymentGateway,
    };

    let response = await institutionService.updatePricingConfig(tempobj, token);
    if (response.status === 200 || response.status === 201) {
      // setParentFormData(response.data.data.payment);
      if (typeof successNotification === 'function') {
        successNotification("Payment info Updated");
      }
      getPaymentInfo();
      return true;
    } else {
      if (typeof errorNotification === 'function') {
        errorNotification(response.data.message);
      }
      return false;
    }
  };

  const updateCountryPaymentInfo = async (formData, token) => {
    const regionIso3 = countries.find(c => c.name.toLowerCase() === formData.region?.toLowerCase())?.codeIso3 || formData.regionIso3;

    const tempobj = {
      regionIso3: regionIso3,
      currency: formData?.currency,
      taxType: formData?.taxType,
      // gstin: formData?.gstin,
      taxRate: parseInt(formData?.taxRate || 0),
      paymentGateway: formData?.paymentGateway,
    };

    let response = await institutionService.updatePricingConfig(tempobj, token);
    if (response.status === 200 || response.status === 201) {
      // setParentFormData(response.data.data.payment);
      if (typeof successNotification === 'function') {
        successNotification("Payment info Updated");
      }
      getPaymentInfo();
      return true;
    } else {
      if (typeof errorNotification === 'function') {
        errorNotification(response.data.message);
      }
      return false;
    }
  };

  const {
    formData,
    setFormData,
    formErrors,
    loading,
    handleInputChange,
    handlePhoneChange: handlePhoneChangeHook,
    handleSelectChange,
    handleSubmit,
    handleCountrySubmit,
  } = usePaymentForm(globalData, updatePaymentInfo, updateCountryPaymentInfo);

  // useEffect(() => {
  //   if (globalData) {
  //     setFormData(globalData);
  //   }
  // }, [globalData, setFormData]);

  const handleCollapseChange = (key) => {
    setActiveKey(activeKey === key ? null : key);
  };

  const handleAddCountryClick = () => {
    setIsCountrySelectorVisible(true);
  };

  const handleCountrySelectorClose = () => {
    setIsCountrySelectorVisible(false);
  };

  const handleCountrySelect = (country) => {
    addCountryPricing(country);
    setSelectedCountries([...selectedCountries, country?.name]);
  };

  const handleUpdateCountryPricing = (regionOrId, field, value) => {
    const isLocalCountry = allCountryData.find(c =>
      (c.id === regionOrId || c.region === regionOrId) && c.isLocal
    );
    if (isLocalCountry) {
      updateCountryPricing(regionOrId, field, value);
    } else {
      const regionKey = typeof regionOrId === 'string' ? regionOrId.toLowerCase() : regionOrId;
      setApiCountryUpdates(prev => {
        const updated = {
          ...prev,
          [regionKey]: {
            ...(prev[regionKey] || {}),
            [field]: value
          }
        };
        return updated;
      });
    }
  };

  const handleRemoveCountryPricing = async (countryData) => {
    const result = await removeCountryPricing(countryData);

    if (result) {
      setCurrenciesData(prevData => {
        if (!prevData) return prevData;
        return prevData.filter(item =>
          item.region.toLowerCase() !== countryData.region.toLowerCase()
        );
      });

      const regionKey = countryData.region.toLowerCase();
      setApiCountryUpdates(prev => {
        const updated = { ...prev };
        delete updated[regionKey];
        return updated;
      });
    }

    return result;
  };

  const getPaymentGatewayValue = (value, options) => {
    const selected = options.find(option => option.value === value);
    const wayvidaOption = options.find(option => option.value === "wayvida");
    const razorpayOption = options.find(option => option.value === "razorpay");
    const defaultCurrency = formData?.currency;
    const defaultPaymentGateway = tenantPricingConfig?.paymentGateway;

    if (selected) {
      return selected.value;
    }

    if (defaultPaymentGateway && (defaultPaymentGateway === "wayvida" || defaultPaymentGateway === "razorpay")) {
      return defaultPaymentGateway;
    }

    if (defaultCurrency === "INR" || defaultCurrency === "" || !defaultCurrency) {
      if (wayvidaOption) {
        return wayvidaOption.value;
      }
    } else {
      if (razorpayOption) {
        return razorpayOption.value;
      }
    }

    if (options.length > 0) {
      return options[0].value;
    }

    return null;
  };

  const handleImageError = (e) => {
    e.target.src = GlobalIcon;
  };

  const renderCountryPanels = () => {
    return allCountryData.map((country, index) => {
      const countryFlag = countries?.find(c => c.name.toLowerCase() === country.region.toLowerCase())?.flag;
      const panelKey = country.id || `country-${country.regionIso3 || country.region}-${index}`;
      const matchingConfig = tenantPricingConfig.find(item => {
        if (item.region === country.region) return true;
        if (item.regionIso3 && country.regionIso3) {
          return item.regionIso3.toLowerCase() === country.regionIso3.toLowerCase();
        }
        return false;
      }) || null;

      return (
        <Panel
          header={
            <div className="country-collapse-header">
              <img
                src={countryFlag || GlobalIcon}
                alt={`${country.region} flag`}
                className="country-flag"
                onError={handleImageError}
              />
              <span className="country-name">{country.region}</span>
            </div>
          }
          key={panelKey}
          className="payment-collapse-custom-panel"
        >
          <CountrySpecificForm
            countryData={country}
            updateCountryPricing={handleUpdateCountryPricing}
            onRemove={handleRemoveCountryPricing}
            loading={loading}
            handleCountrySubmit={() => handleCountrySubmit(country)}
            submitButtonText="Save"
            getPaymentInfo={getPaymentInfo}
            countries={countries}
            getPaymentGatewayValue={getPaymentGatewayValue}
            tenantPaymentData={tenantPaymentData}
            tenantPricingConfig={matchingConfig}
          />
        </Panel>
      );
    });
  };

  return (
    <div className="payment-module">
      <Collapse
        bordered={false}
        accordion
        expandIconPosition="right"
        expandIcon={({ isActive }) => (
          <DownOutlined
            rotate={isActive ? 180 : 0}
            style={{ padding: "0px", fontSize: 14, color: "#495761" }}
          />
        )}
        className="settings-collapse-custom-collapse payment-module-collapse"
        activeKey={activeKey}
        onChange={handleCollapseChange}
      >
        <Panel
          header="Payment"
          key="1"
          className="settings-collapse-custom-panel"
        >
          <Collapse
            bordered={false}
            accordion
            expandIconPosition="right"
            expandIcon={({ isActive }) => (
              <DownOutlined
                rotate={isActive ? 180 : 0}
                style={{ padding: "0px", fontSize: 14, color: "#495761" }}
              />
            )}
            className="payment-collapse-custom-collapse"
          >
            <Panel
              header={
                <div className="country-collapse-header">
                  <img
                    src={GlobalIcon}
                    alt="Global Icon"
                    className="global-icon"
                  />
                  <span className="country-name">Global <span className="default-tag">( Default pricing option for all countries unless a separate country-specific price is set )</span></span>
                </div>
              }
              key="global"
              className="payment-collapse-custom-panel"
            >
              <PaymentForm
                formData={formData}
                formErrors={formErrors}
                loading={loading || currenciesLoading}
                handleInputChange={handleInputChange}
                handlePhoneChange={handlePhoneChangeHook}
                handleSelectChange={handleSelectChange}
                handleSubmit={handleSubmit}
                submitButtonText="Save"
                countries={countries}
                getPaymentInfo={getPaymentInfo}
                tenantPaymentData={tenantPaymentData}
                tenantPricingConfig={tenantPricingConfig.find(item => item.region === "Global" || (item.regionIso3 && item.regionIso3.toLowerCase() === "global")) || null}
                getPaymentGatewayValue={getPaymentGatewayValue}
              />
            </Panel>

            {renderCountryPanels()}
          </Collapse>

          <Button
            // type="dashed"
            block
            onClick={handleAddCountryClick}
            className="add-country-button pm-btn-secondary"
          >
            <span><PlusCircleFilled /></span> Add Country Specific Pricing
          </Button>

          <CountrySelector
            visible={isCountrySelectorVisible}
            onClose={handleCountrySelectorClose}
            onSelect={handleCountrySelect}
            countries={countries}
            loading={countriesLoading}
            selectedCountries={selectedCountries}
            allCountryData={allCountryData}
          />

        </Panel>
      </Collapse>
    </div>
  );
};

export default PaymentInfoRevamped;
